import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

// POST - Créer une nouvelle page
export async function POST(req: Request) {
  try {
    const { projectId, path, name } = await req.json()

    if (!projectId || !path) {
      return NextResponse.json({ error: 'projectId et path requis' }, { status: 400 })
    }

    const defaultHtml = `<div style="min-height:100vh;background:linear-gradient(135deg,#1a1a2e 0%,#16213e 100%);display:flex;align-items:center;justify-content:center;font-family:'Segoe UI',Arial,sans-serif;color:white;text-align:center;padding:20px">
      <div>
        <div style="font-size:48px;margin-bottom:16px">📄</div>
        <h1 style="font-size:28px;font-weight:bold;margin-bottom:12px">${path}</h1>
        <p style="color:#94a3b8">Nouvelle page - décris ce que tu veux</p>
      </div>
    </div>`

    const { data: page, error } = await supabase
      .from('pages')
      .insert({
        project_id: projectId,
        name: name || path.split('/').pop() || 'page',
        path: path,
        html_content: defaultHtml
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ page })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// PUT - Mettre à jour une page
export async function PUT(req: Request) {
  try {
    const { pageId, html_content } = await req.json()

    if (!pageId) {
      return NextResponse.json({ error: 'pageId requis' }, { status: 400 })
    }

    const { data: page, error } = await supabase
      .from('pages')
      .update({ html_content })
      .eq('id', pageId)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ page })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE - Supprimer une page
export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')

  if (!id) {
    return NextResponse.json({ error: 'ID requis' }, { status: 400 })
  }

  try {
    const { error } = await supabase
      .from('pages')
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
