// Vercel API Helper
// Gère la création de projets et les déploiements

const VERCEL_TOKEN = process.env.VERCEL_TOKEN!
const VERCEL_TEAM_ID = process.env.VERCEL_TEAM_ID // Optionnel

const headers = {
  'Authorization': `Bearer ${VERCEL_TOKEN}`,
  'Content-Type': 'application/json',
}

const teamQuery = VERCEL_TEAM_ID ? `?teamId=${VERCEL_TEAM_ID}` : ''

// Créer un projet Vercel lié à un repo GitHub
export async function createVercelProject(
  name: string,
  githubRepo: string,
  githubUsername: string
): Promise<{
  success: boolean
  projectId?: string
  url?: string
  error?: string
}> {
  try {
    const response = await fetch(`https://api.vercel.com/v10/projects${teamQuery}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name,
        framework: null, // Site statique
        gitRepository: {
          type: 'github',
          repo: `${githubUsername}/${githubRepo}`
        },
        buildCommand: null,
        outputDirectory: null,
        installCommand: null,
      })
    })

    if (response.ok) {
      const data = await response.json()
      return {
        success: true,
        projectId: data.id,
        url: `https://${name}.vercel.app`
      }
    } else {
      const error = await response.json()
      
      // Si le projet existe déjà, récupérer ses infos
      if (error.error?.code === 'project_already_exists') {
        const existingProject = await getVercelProject(name)
        if (existingProject) {
          return {
            success: true,
            projectId: existingProject.id,
            url: `https://${name}.vercel.app`
          }
        }
      }
      
      return { success: false, error: error.error?.message || 'Erreur Vercel' }
    }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

// Récupérer un projet Vercel par son nom
export async function getVercelProject(name: string): Promise<{
  id: string
  name: string
} | null> {
  try {
    const response = await fetch(
      `https://api.vercel.com/v9/projects/${name}${teamQuery}`,
      { headers }
    )
    
    if (response.ok) {
      return await response.json()
    }
    return null
  } catch {
    return null
  }
}

// Supprimer un projet Vercel
export async function deleteVercelProject(projectId: string): Promise<boolean> {
  try {
    const response = await fetch(
      `https://api.vercel.com/v9/projects/${projectId}${teamQuery}`,
      {
        method: 'DELETE',
        headers
      }
    )
    return response.ok
  } catch {
    return false
  }
}

// Déclencher un déploiement
export async function triggerDeployment(projectName: string): Promise<{
  success: boolean
  deploymentUrl?: string
  error?: string
}> {
  try {
    // Créer un déploiement hook ou utiliser l'API de déploiement
    const response = await fetch(`https://api.vercel.com/v13/deployments${teamQuery}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: projectName,
        target: 'production',
        gitSource: {
          type: 'github',
          ref: 'main',
          repoId: projectName // Vercel résout automatiquement
        }
      })
    })

    if (response.ok) {
      const data = await response.json()
      return {
        success: true,
        deploymentUrl: `https://${data.url}`
      }
    } else {
      const error = await response.json()
      return { success: false, error: error.error?.message }
    }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

// Déployer des fichiers directement (sans GitHub)
export async function deployFiles(
  projectName: string,
  files: { path: string; content: string }[]
): Promise<{
  success: boolean
  url?: string
  error?: string
}> {
  try {
    // Préparer les fichiers pour Vercel
    const vercelFiles = files.map(f => ({
      file: f.path,
      data: f.content
    }))

    const response = await fetch(`https://api.vercel.com/v13/deployments${teamQuery}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: projectName,
        files: vercelFiles,
        target: 'production',
        projectSettings: {
          framework: null
        }
      })
    })

    if (response.ok) {
      const data = await response.json()
      return {
        success: true,
        url: `https://${data.url}`
      }
    } else {
      const error = await response.json()
      return { success: false, error: error.error?.message || 'Erreur déploiement' }
    }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
