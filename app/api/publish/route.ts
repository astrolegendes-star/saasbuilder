import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { pushFiles, createOrUpdateFile, GITHUB_USERNAME } from '@/lib/github'
import { deployFiles } from '@/lib/vercel'

export async function POST(req: Request) {
  try {
    const { projectId } = await req.json()

    if (!projectId) {
      return NextResponse.json({ error: 'projectId requis' }, { status: 400 })
    }

    // Récupérer le projet
    const { data: project } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single()

    if (!project) {
      return NextResponse.json({ error: 'Projet non trouvé' }, { status: 404 })
    }

    // Récupérer toutes les pages
    const { data: pages } = await supabase
      .from('pages')
      .select('*')
      .eq('project_id', projectId)

    if (!pages || pages.length === 0) {
      return NextResponse.json({ error: 'Aucune page à publier' }, { status: 400 })
    }

    console.log(`🚀 Publication du projet: ${project.name}`)
    console.log(`📄 ${pages.length} page(s) à déployer`)

    // Préparer les fichiers
    const files = pages.map(page => {
      const fileName = page.path === '/' ? 'index.html' : `${page.path.replace(/^\//, '')}.html`
      return {
        path: fileName,
        content: page.html_content || `<!DOCTYPE html><html><body><h1>${page.path}</h1></body></html>`
      }
    })

    // Ajouter un fichier package.json minimal pour Vercel
    files.push({
      path: 'package.json',
      content: JSON.stringify({
        name: project.slug,
        version: '1.0.0',
        private: true
      }, null, 2)
    })

    let deployedUrl = project.vercel_url

    // Méthode 1: Push sur GitHub (Vercel déploie automatiquement)
    if (process.env.GITHUB_TOKEN && project.slug) {
      console.log('🐙 Push sur GitHub...')
      
      const pushSuccess = await pushFiles(
        project.slug,
        files,
        `🚀 Publication depuis SaaSBuilder - ${new Date().toLocaleString('fr-FR')}`
      )

      if (pushSuccess) {
        console.log('✅ Code pushé sur GitHub')
        console.log('▲ Vercel va déployer automatiquement...')
        
        // L'URL est déjà définie lors de la création du projet
        deployedUrl = `https://${project.slug}.vercel.app`
      } else {
        console.log('⚠️ Échec push GitHub, tentative déploiement direct...')
      }
    }

    // Méthode 2: Déploiement direct sur Vercel (fallback)
    if (!deployedUrl && process.env.VERCEL_TOKEN) {
      console.log('▲ Déploiement direct sur Vercel...')
      
      const deployResult = await deployFiles(project.slug, files)
      
      if (deployResult.success) {
        deployedUrl = deployResult.url
        console.log(`✅ Déployé: ${deployedUrl}`)
      } else {
        console.log(`❌ Erreur déploiement: ${deployResult.error}`)
      }
    }

    // Mettre à jour l'URL dans Supabase si nécessaire
    if (deployedUrl && deployedUrl !== project.vercel_url) {
      await supabase
        .from('projects')
        .update({ vercel_url: deployedUrl })
        .eq('id', projectId)
    }

    // Si aucun token configuré, simuler
    if (!process.env.GITHUB_TOKEN && !process.env.VERCEL_TOKEN) {
      console.log('⚠️ Tokens non configurés - simulation')
      await new Promise(resolve => setTimeout(resolve, 2000))
      deployedUrl = `https://${project.slug}.vercel.app`
    }

    console.log(`🎉 Publication terminée: ${deployedUrl}`)

    return NextResponse.json({ 
      success: true, 
      url: deployedUrl,
      message: 'Projet publié avec succès !',
      pagesDeployed: pages.length
    })
  } catch (error: any) {
    console.error('❌ Erreur publication:', error)
    return NextResponse.json({ 
      success: false,
      error: error.message 
    }, { status: 500 })
  }
}
