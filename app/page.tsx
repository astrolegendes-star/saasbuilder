'use client'

import { useState, useEffect } from 'react'
import { Plus, Trash2, ExternalLink, Folder, Loader2 } from 'lucide-react'
import Link from 'next/link'

type Project = {
  id: string
  name: string
  slug: string
  description?: string
  vercel_url?: string
  created_at: string
  updated_at: string
}

export default function HomePage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [newProjectName, setNewProjectName] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  useEffect(() => {
    loadProjects()
  }, [])

  const loadProjects = async () => {
    try {
      const res = await fetch('/api/projects')
      const data = await res.json()
      setProjects(data.projects || [])
    } catch (error) {
      console.error('Erreur chargement projets:', error)
    } finally {
      setLoading(false)
    }
  }

  const createProject = async () => {
    if (!newProjectName.trim()) return
    setCreating(true)

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newProjectName })
      })
      const data = await res.json()
      
      if (data.project) {
        setProjects([data.project, ...projects])
        setNewProjectName('')
        setShowModal(false)
      }
    } catch (error) {
      console.error('Erreur création projet:', error)
    } finally {
      setCreating(false)
    }
  }

  const deleteProject = async (projectId: string) => {
    if (!confirm('Supprimer ce projet ? Cette action est irréversible.')) return
    setDeleting(projectId)

    try {
      await fetch(`/api/projects?id=${projectId}`, { method: 'DELETE' })
      setProjects(projects.filter(p => p.id !== projectId))
    } catch (error) {
      console.error('Erreur suppression:', error)
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-white/5 bg-black/20 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">⚡</span>
            <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              SaaSBuilder
            </span>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            Nouveau Projet
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Mes Projets</h1>
          <p className="text-slate-400">Crée et gère tes SaaS en quelques clics</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🚀</div>
            <h2 className="text-xl font-semibold mb-2">Aucun projet</h2>
            <p className="text-slate-400 mb-6">Crée ton premier SaaS maintenant !</p>
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg font-medium hover:opacity-90 transition-opacity"
            >
              <Plus className="w-5 h-5" />
              Créer un projet
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* New Project Card */}
            <button
              onClick={() => setShowModal(true)}
              className="group border-2 border-dashed border-white/10 rounded-xl p-8 flex flex-col items-center justify-center gap-4 hover:border-purple-500/50 hover:bg-purple-500/5 transition-all min-h-[200px]"
            >
              <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-purple-500/20 transition-colors">
                <Plus className="w-6 h-6 text-slate-400 group-hover:text-purple-400" />
              </div>
              <span className="text-slate-400 group-hover:text-purple-400 font-medium">
                Nouveau Projet
              </span>
            </button>

            {/* Project Cards */}
            {projects.map((project) => (
              <div
                key={project.id}
                className="bg-white/5 border border-white/10 rounded-xl overflow-hidden hover:border-purple-500/30 transition-all group"
              >
                <Link href={`/projects/${project.slug}`} className="block p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                      <Folder className="w-6 h-6 text-purple-400" />
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold mb-1 group-hover:text-purple-400 transition-colors">
                    {project.name}
                  </h3>
                  <p className="text-sm text-slate-400 mb-4">
                    {project.description || 'Aucune description'}
                  </p>
                  <div className="text-xs text-slate-500">
                    Modifié {new Date(project.updated_at).toLocaleDateString('fr-FR')}
                  </div>
                </Link>
                
                <div className="px-6 py-3 border-t border-white/5 flex items-center justify-between bg-white/[0.02]">
                  {project.vercel_url ? (
                    <a
                      href={project.vercel_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-purple-400 hover:text-purple-300 flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Voir le site
                    </a>
                  ) : (
                    <span className="text-sm text-slate-500">Non publié</span>
                  )}
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      deleteProject(project.id)
                    }}
                    disabled={deleting === project.id}
                    className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {deleting === project.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal Nouveau Projet */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 w-full max-w-md animate-slideIn">
            <h2 className="text-xl font-bold mb-4">Nouveau Projet</h2>
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Nom du projet..."
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl mb-4 focus:outline-none focus:border-purple-500 transition-colors"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && createProject()}
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-3 bg-white/5 hover:bg-white/10 rounded-xl transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={createProject}
                disabled={creating || !newProjectName.trim()}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {creating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Création...
                  </>
                ) : (
                  'Créer'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
