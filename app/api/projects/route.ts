import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { createGithubRepo, deleteGithubRepo, GITHUB_USERNAME } from '@/lib/github'
import { createVercelProject, deleteVercelProject } from '@/lib/vercel'

// GET - Récupérer tous les projets ou un projet par slug
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const slug = searchParams.get('slug')

  try {
    if (slug) {
      const { data: project, error: projectError } = await supabase
        .from('projects')
        .select('*')
        .eq('slug', slug)
        .single()

      if (projectError || !project) {
        return NextResponse.json({ error: 'Projet non trouvé' }, { status: 404 })
      }

      const { data: pages } = await supabase
        .from('pages')
        .select('*')
        .eq('project_id', project.id)
        .order('path')

      const { data: dbTables } = await supabase
        .from('db_tables')
        .select('*')
        .eq('project_id', project.id)

      return NextResponse.json({ project, pages: pages || [], dbTables: dbTables || [] })
    } else {
      const { data: projects, error } = await supabase
        .from('projects')
        .select('*')
        .order('updated_at', { ascending: false })

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json({ projects: projects || [] })
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST - Créer un nouveau projet avec GitHub + Vercel
export async function POST(req: Request) {
  try {
    const { name } = await req.json()

    if (!name) {
      return NextResponse.json({ error: 'Nom requis' }, { status: 400 })
    }

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      + '-' + Date.now().toString(36)

    console.log(`📁 Création du projet: ${name} (${slug})`)

    let githubRepo = null
    let vercelUrl = null
    let vercelProjectId = null

    // 1. Créer le repo GitHub
    if (process.env.GITHUB_TOKEN) {
      console.log('🐙 Création du repo GitHub...')
      const githubResult = await createGithubRepo(slug, `${name} - Créé avec SaaSBuilder`)
      
      if (githubResult.success) {
        githubRepo = githubResult.repoUrl
        console.log(`✅ Repo GitHub créé: ${githubRepo}`)

        // 2. Créer le projet Vercel
        if (process.env.VERCEL_TOKEN) {
          console.log('▲ Création du projet Vercel...')
          await new Promise(resolve => setTimeout(resolve, 2000))
          
          const vercelResult = await createVercelProject(slug, slug, GITHUB_USERNAME)
          
          if (vercelResult.success) {
            vercelUrl = vercelResult.url
            vercelProjectId = vercelResult.projectId
            console.log(`✅ Projet Vercel créé: ${vercelUrl}`)
          } else {
            console.log(`⚠️ Vercel: ${vercelResult.error}`)
          }
        }
      } else {
        console.log(`⚠️ GitHub: ${githubResult.error}`)
      }
    }

    // 3. Créer dans Supabase
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .insert({ 
        name, 
        slug,
        github_repo: githubRepo,
        vercel_url: vercelUrl,
        vercel_project_id: vercelProjectId
      })
      .select()
      .single()

    if (projectError) {
      return NextResponse.json({ error: projectError.message }, { status: 500 })
    }

    // 4. Créer la page d'accueil
    const defaultHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${name}</title>
</head>
<body style="margin:0;padding:0;min-height:100vh;background:linear-gradient(135deg,#1a1a2e 0%,#16213e 100%);font-family:'Segoe UI',Arial,sans-serif;color:white;display:flex;align-items:center;justify-content:center;text-align:center">
  <div>
    <div style="font-size:64px;margin-bottom:24px">🚀</div>
    <h1 style="font-size:36px;font-weight:bold;margin-bottom:16px">${name}</h1>
    <p style="color:#94a3b8;font-size:18px">Décris ce que tu veux créer dans le chat</p>
  </div>
</body>
</html>`

    await supabase
      .from('pages')
      .insert({
        project_id: project.id,
        name: 'index',
        path: '/',
        html_content: defaultHtml
      })

    return NextResponse.json({ 
      project,
      githubCreated: !!githubRepo,
      vercelCreated: !!vercelUrl
    })
  } catch (error: any) {
    console.error('Erreur création projet:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE - Supprimer un projet
export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')

  if (!id) {
    return NextResponse.json({ error: 'ID requis' }, { status: 400 })
  }

  try {
    const { data: project } = await supabase
      .from('projects')
      .select('*')
      .eq('id', id)
      .single()

    if (project) {
      if (process.env.GITHUB_TOKEN && project.slug) {
        await deleteGithubRepo(project.slug)
      }
      if (process.env.VERCEL_TOKEN && project.vercel_project_id) {
        await deleteVercelProject(project.vercel_project_id)
      }
    }

    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', id)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
