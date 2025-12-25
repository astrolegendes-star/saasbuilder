'use client'

import { useState, useEffect, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  ChevronLeft, Plus, Trash2, Send, Loader2, ExternalLink, 
  FileCode, Home, Settings, Monitor, Tablet, Smartphone,
  Database, X, Check, MoreVertical
} from 'lucide-react'

type Page = {
  id: string
  project_id: string
  name: string
  path: string
  html_content?: string
  created_at: string
}

type Project = {
  id: string
  name: string
  slug: string
  vercel_url?: string
}

type Message = {
  id?: string
  role: 'user' | 'assistant'
  content: string
}

type DbChange = {
  table: string
  action: string
  columns: string[]
}

export default function ProjectEditor() {
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string

  const [project, setProject] = useState<Project | null>(null)
  const [pages, setPages] = useState<Page[]>([])
  const [selectedPage, setSelectedPage] = useState<Page | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [previewHtml, setPreviewHtml] = useState('')
  const [viewMode, setViewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')
  const [dbChanges, setDbChanges] = useState<DbChange[]>([])
  const [showDbPanel, setShowDbPanel] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [publishSuccess, setPublishSuccess] = useState(false)
  const [loading, setLoading] = useState(true)
  const [creatingPage, setCreatingPage] = useState(false)
  const [newPagePath, setNewPagePath] = useState('')

  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadProject()
  }, [slug])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (selectedPage?.html_content) {
      setPreviewHtml(selectedPage.html_content)
    }
  }, [selectedPage])

  const loadProject = async () => {
    try {
      const res = await fetch(`/api/projects?slug=${slug}`)
      const data = await res.json()
      
      if (data.project) {
        setProject(data.project)
        setPages(data.pages || [])
        
        // Select first page or create default
        if (data.pages && data.pages.length > 0) {
          setSelectedPage(data.pages[0])
          if (data.pages[0].html_content) {
            setPreviewHtml(data.pages[0].html_content)
          }
        }
        
        // Load db tables
        if (data.dbTables) {
          setDbChanges(data.dbTables.map((t: any) => ({
            table: t.name,
            action: 'EXISTS',
            columns: t.columns?.map((c: any) => c.name) || []
          })))
        }
      } else {
        router.push('/')
      }
    } catch (error) {
      console.error('Erreur chargement projet:', error)
    } finally {
      setLoading(false)
    }
  }

  const createPage = async () => {
    if (!newPagePath.trim() || !project) return
    
    const path = newPagePath.startsWith('/') ? newPagePath : `/${newPagePath}`
    setCreatingPage(true)

    try {
      const res = await fetch('/api/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: project.id,
          path: path,
          name: path.split('/').pop() || 'page'
        })
      })
      const data = await res.json()
      
      if (data.page) {
        setPages([...pages, data.page])
        setSelectedPage(data.page)
        setNewPagePath('')
        setPreviewHtml(data.page.html_content || '')
      }
    } catch (error) {
      console.error('Erreur création page:', error)
    } finally {
      setCreatingPage(false)
    }
  }

  const deletePage = async (pageId: string) => {
    if (!confirm('Supprimer cette page ?')) return

    try {
      await fetch(`/api/pages?id=${pageId}`, { method: 'DELETE' })
      const newPages = pages.filter(p => p.id !== pageId)
      setPages(newPages)
      
      if (selectedPage?.id === pageId) {
        setSelectedPage(newPages[0] || null)
      }
    } catch (error) {
      console.error('Erreur suppression page:', error)
    }
  }

  const handleSend = async () => {
    if (!input.trim() || isGenerating || !selectedPage || !project) return

    const userMessage = input.trim()
    setMessages(prev => [...prev, { role: 'user', content: userMessage }])
    setInput('')
    setIsGenerating(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          projectId: project.id,
          pageId: selectedPage.id,
          pagePath: selectedPage.path,
          existingHtml: previewHtml
        })
      })

      const data = await res.json()
      
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: data.message || 'Voilà !' 
      }])
      
      if (data.preview) {
        setPreviewHtml(data.preview)
        // Update page in list
        setPages(pages.map(p => 
          p.id === selectedPage.id 
            ? { ...p, html_content: data.preview }
            : p
        ))
        setSelectedPage({ ...selectedPage, html_content: data.preview })
      }
      
      if (data.newPages && data.newPages.length > 0) {
        setPages([...pages, ...data.newPages])
      }
      
      if (data.dbChanges && data.dbChanges.length > 0) {
        setDbChanges(prev => [...prev, ...data.dbChanges])
        setShowDbPanel(true)
      }
    } catch (error) {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: '❌ Erreur de connexion' 
      }])
    } finally {
      setIsGenerating(false)
    }
  }

  const handlePublish = async () => {
    if (!project) return
    setPublishing(true)

    try {
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: project.id,
          pages: pages
        })
      })

      const data = await res.json()
      
      if (data.success) {
        setPublishSuccess(true)
        if (data.url) {
          setProject({ ...project, vercel_url: data.url })
        }
        setTimeout(() => setPublishSuccess(false), 3000)
      }
    } catch (error) {
      console.error('Erreur publication:', error)
    } finally {
      setPublishing(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <p className="text-slate-400">Projet non trouvé</p>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-white overflow-hidden">
      {/* Top Bar */}
      <header className="h-14 border-b border-white/5 bg-black/40 backdrop-blur-xl flex items-center justify-between px-4 flex-shrink-0">
        <div className="flex items-center gap-4">
          <Link 
            href="/" 
            className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="text-sm">Projets</span>
          </Link>
          <div className="h-6 w-px bg-white/10" />
          <span className="font-semibold">{project.name}</span>
        </div>

        <div className="flex items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex bg-white/5 rounded-lg p-1">
            {[
              { mode: 'desktop' as const, icon: Monitor },
              { mode: 'tablet' as const, icon: Tablet },
              { mode: 'mobile' as const, icon: Smartphone }
            ].map(({ mode, icon: Icon }) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === mode 
                    ? 'bg-white/10 text-white' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>

          {/* DB Panel Toggle */}
          {dbChanges.length > 0 && (
            <button
              onClick={() => setShowDbPanel(!showDbPanel)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                showDbPanel 
                  ? 'bg-emerald-500/20 text-emerald-400' 
                  : 'bg-white/5 text-slate-400 hover:text-white'
              }`}
            >
              <Database className="w-4 h-4" />
              <span>{dbChanges.length}</span>
            </button>
          )}

          {/* Publish Button */}
          <button
            onClick={handlePublish}
            disabled={publishing}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
              publishSuccess
                ? 'bg-emerald-500 text-white'
                : 'bg-gradient-to-r from-purple-500 to-pink-500 hover:opacity-90'
            } disabled:opacity-50`}
          >
            {publishing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Publication...
              </>
            ) : publishSuccess ? (
              <>
                <Check className="w-4 h-4" />
                Publié !
              </>
            ) : (
              'Publier'
            )}
          </button>

          {project.vercel_url && (
            <a
              href={project.vercel_url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 text-slate-400 hover:text-white transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Pages Sidebar */}
        <aside className="w-56 border-r border-white/5 bg-black/20 flex flex-col flex-shrink-0">
          <div className="p-3 border-b border-white/5">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Pages
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newPagePath}
                onChange={(e) => setNewPagePath(e.target.value)}
                placeholder="/nouvelle-page"
                className="flex-1 px-2 py-1.5 bg-white/5 border border-white/10 rounded text-sm focus:outline-none focus:border-purple-500"
                onKeyDown={(e) => e.key === 'Enter' && createPage()}
              />
              <button
                onClick={createPage}
                disabled={creatingPage || !newPagePath.trim()}
                className="p-1.5 bg-purple-500 rounded hover:bg-purple-600 transition-colors disabled:opacity-50"
              >
                {creatingPage ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto p-2">
            {pages.map((page) => (
              <div
                key={page.id}
                className={`group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                  selectedPage?.id === page.id
                    ? 'bg-purple-500/20 text-purple-300'
                    : 'hover:bg-white/5 text-slate-300'
                }`}
                onClick={() => setSelectedPage(page)}
              >
                <FileCode className="w-4 h-4 flex-shrink-0" />
                <span className="flex-1 truncate text-sm">{page.path}</span>
                {pages.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      deletePage(page.id)
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 hover:text-red-400 rounded transition-all"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </nav>
        </aside>

        {/* Chat Panel */}
        <div className="w-96 border-r border-white/5 flex flex-col bg-black/10 flex-shrink-0">
          <div className="p-4 border-b border-white/5">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <span>💬</span>
              <span>Chat</span>
              {selectedPage && (
                <>
                  <span className="text-white/20">•</span>
                  <span className="text-purple-400">{selectedPage.path}</span>
                </>
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center py-8 text-slate-500">
                <p className="mb-2">👋 Décris ce que tu veux créer</p>
                <p className="text-sm">sur la page <span className="text-purple-400">{selectedPage?.path}</span></p>
              </div>
            )}
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`animate-slideIn ${
                  msg.role === 'user' ? 'flex justify-end' : ''
                }`}
              >
                <div
                  className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-purple-500 to-pink-500 rounded-br-sm'
                      : 'bg-white/5 border border-white/5 rounded-bl-sm'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {isGenerating && (
              <div className="flex items-center gap-2 text-slate-400 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                Claude génère...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-white/5">
            <div className="flex gap-2 bg-white/5 rounded-xl p-1.5 border border-white/5">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                placeholder="Décris ce que tu veux..."
                className="flex-1 bg-transparent px-3 py-2 text-sm focus:outline-none"
                disabled={!selectedPage}
              />
              <button
                onClick={handleSend}
                disabled={isGenerating || !input.trim() || !selectedPage}
                className="p-2 bg-purple-500 rounded-lg hover:bg-purple-600 transition-colors disabled:opacity-50 disabled:hover:bg-purple-500"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Preview Panel */}
        <div className="flex-1 flex flex-col min-w-0 bg-slate-900/50">
          <div className="px-4 py-2 border-b border-white/5 flex items-center gap-3 bg-black/20">
            <span className="text-sm text-slate-400">Preview</span>
            <div className="flex items-center gap-1.5 px-2 py-1 bg-emerald-500/10 rounded text-xs text-emerald-400">
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
              Live
            </div>
          </div>
          
          <div className={`flex-1 flex items-center justify-center p-4 ${
            viewMode !== 'desktop' ? 'bg-slate-950' : ''
          }`}>
            <iframe
              srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>*{margin:0;padding:0;box-sizing:border-box;}</style></head><body>${previewHtml || '<div style="min-height:100vh;background:linear-gradient(135deg,#1a1a2e,#16213e);display:flex;align-items:center;justify-content:center;font-family:Arial,sans-serif;color:white;text-align:center;padding:20px"><div><div style="font-size:48px;margin-bottom:16px">🚀</div><h1 style="margin-bottom:8px">Page vide</h1><p style="color:#94a3b8">Décris ce que tu veux dans le chat</p></div></div>'}</body></html>`}
              className={`bg-white transition-all duration-300 ${
                viewMode === 'mobile' 
                  ? 'w-[375px] h-[667px] rounded-3xl border-8 border-slate-700' 
                  : viewMode === 'tablet' 
                  ? 'w-[768px] h-full rounded-2xl border-8 border-slate-700' 
                  : 'w-full h-full'
              }`}
              title="Preview"
            />
          </div>
        </div>

        {/* DB Panel */}
        {showDbPanel && (
          <aside className="w-72 border-l border-white/5 bg-black/20 flex flex-col flex-shrink-0">
            <div className="p-4 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-400" />
                <span className="font-medium">Base de données</span>
              </div>
              <button
                onClick={() => setShowDbPanel(false)}
                className="p-1 hover:bg-white/10 rounded transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {dbChanges.map((change, i) => (
                <div
                  key={i}
                  className="bg-white/5 border border-white/5 rounded-lg p-3"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                      change.action === 'CREATE' 
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-blue-500/20 text-blue-400'
                    }`}>
                      {change.action}
                    </span>
                    <span className="font-medium text-sm">{change.table}</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {change.columns.map((col, j) => (
                      <span
                        key={j}
                        className="px-2 py-0.5 bg-purple-500/10 text-purple-300 rounded text-xs"
                      >
                        {col}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}
