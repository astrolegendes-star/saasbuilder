import Anthropic from '@anthropic-ai/sdk'
import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
})

const SYSTEM_PROMPT = `Tu es un expert en création de sites web et SaaS. Tu génères du code HTML de haute qualité.

CONTEXTE: L'utilisateur travaille sur une page spécifique de son projet. Tu dois créer ou modifier le contenu de cette page.

RÈGLE ABSOLUE: Réponds UNIQUEMENT avec un JSON valide. Pas de texte avant ou après, pas de backticks.

FORMAT DE RÉPONSE:
{"message": "Court message friendly avec emojis", "preview": "HTML complet avec styles inline", "dbChanges": [], "newPages": []}

RÈGLES POUR LE HTML (preview):
- Styles INLINE uniquement (pas de <style> ni CSS externe)
- Toujours min-height: 100vh
- Background sombre: linear-gradient(135deg, #0f172a 0%, #1e293b 100%)
- Font: font-family: 'Segoe UI', Arial, sans-serif
- Couleur texte: color: white
- Design moderne: gradients, shadows, glassmorphism, border-radius
- Responsive avec flexbox/grid
- Hover effects avec transition

RÈGLES POUR dbChanges (si base de données nécessaire):
[{"table": "nom_table", "action": "CREATE", "columns": ["id", "nom", "email", "created_at"]}]

RÈGLES POUR newPages (si nouvelles pages à créer):
[{"path": "/nouvelle-page", "name": "nouvelle-page"}]

TYPES DE PAGES:
- "/" ou "landing" → Hero, features, testimonials, CTA, footer
- "/pricing" ou "tarifs" → 3 plans avec prix et features
- "/login" ou "connexion" → Formulaire de connexion élégant
- "/register" ou "inscription" → Formulaire d'inscription
- "/dashboard" → Sidebar + stats + graphiques
- "/contact" → Formulaire de contact avec carte

RAPPEL: JSON pur uniquement, rien d'autre !`

export async function POST(req: Request) {
  try {
    const { message, projectId, pageId, pagePath, existingHtml } = await req.json()

    const context = `
PAGE ACTUELLE: ${pagePath}
HTML EXISTANT: ${existingHtml ? 'Oui (modifier si demandé)' : 'Non (créer nouveau)'}
DEMANDE: ${message}
`

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 8192,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: context }]
    })

    const content = response.content[0]
    if (content.type !== 'text') {
      return NextResponse.json({ 
        message: '❌ Erreur de réponse',
        preview: null,
        dbChanges: [],
        newPages: []
      })
    }

    // Nettoyer et parser le JSON
    let text = content.text.trim()
      .replace(/^```json\s*/gi, '')
      .replace(/^```\s*/gi, '')
      .replace(/\s*```$/gi, '')
      .trim()

    const firstBrace = text.indexOf('{')
    const lastBrace = text.lastIndexOf('}')

    if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
      return NextResponse.json({ 
        message: text.substring(0, 300),
        preview: null,
        dbChanges: [],
        newPages: []
      })
    }

    const jsonStr = text.substring(firstBrace, lastBrace + 1)

    try {
      const parsed = JSON.parse(jsonStr)
      
      const result = {
        message: parsed.message || '✅ Voilà !',
        preview: parsed.preview || null,
        dbChanges: Array.isArray(parsed.dbChanges) ? parsed.dbChanges : [],
        newPages: Array.isArray(parsed.newPages) ? parsed.newPages : []
      }

      // Sauvegarder le HTML dans la base
      if (result.preview && pageId) {
        await supabase
          .from('pages')
          .update({ html_content: result.preview })
          .eq('id', pageId)
      }

      // Créer les nouvelles tables si nécessaire
      if (result.dbChanges.length > 0 && projectId) {
        for (const change of result.dbChanges) {
          if (change.action === 'CREATE') {
            await supabase
              .from('db_tables')
              .upsert({
                project_id: projectId,
                name: change.table,
                columns: change.columns.map((c: string) => ({ name: c, type: 'text' }))
              }, { onConflict: 'project_id,name' })
          }
        }
      }

      // Créer les nouvelles pages si demandé
      if (result.newPages.length > 0 && projectId) {
        const createdPages = []
        for (const newPage of result.newPages) {
          const { data: page } = await supabase
            .from('pages')
            .insert({
              project_id: projectId,
              name: newPage.name,
              path: newPage.path,
              html_content: `<div style="min-height:100vh;background:linear-gradient(135deg,#0f172a,#1e293b);display:flex;align-items:center;justify-content:center;font-family:Arial,sans-serif;color:white"><div style="text-align:center"><div style="font-size:48px;margin-bottom:16px">📄</div><h1>${newPage.path}</h1></div></div>`
            })
            .select()
            .single()
          
          if (page) createdPages.push(page)
        }
        result.newPages = createdPages
      }

      return NextResponse.json(result)
    } catch (parseError) {
      console.error('Parse error:', parseError)
      return NextResponse.json({ 
        message: '⚠️ Erreur de parsing, réessaie !',
        preview: null,
        dbChanges: [],
        newPages: []
      })
    }

  } catch (error: any) {
    console.error('API Error:', error)
    return NextResponse.json({ 
      message: `❌ Erreur: ${error.message}`,
      preview: null,
      dbChanges: [],
      newPages: []
    })
  }
}
