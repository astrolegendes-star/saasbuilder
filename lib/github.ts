// GitHub API Helper
// Gère la création de repos et le push de code

const GITHUB_TOKEN = process.env.GITHUB_TOKEN!
const GITHUB_USERNAME = process.env.GITHUB_USERNAME!

const headers = {
  'Authorization': `token ${GITHUB_TOKEN}`,
  'Accept': 'application/vnd.github.v3+json',
  'Content-Type': 'application/json',
}

// Créer un nouveau repository
export async function createGithubRepo(name: string, description?: string): Promise<{
  success: boolean
  repoUrl?: string
  cloneUrl?: string
  error?: string
}> {
  try {
    const response = await fetch('https://api.github.com/user/repos', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name,
        description: description || `Projet créé avec SaaSBuilder`,
        private: false,
        auto_init: true, // Crée un README par défaut
      })
    })

    if (response.status === 201) {
      const data = await response.json()
      return {
        success: true,
        repoUrl: data.html_url,
        cloneUrl: data.clone_url
      }
    } else if (response.status === 422) {
      // Repo existe déjà, c'est OK
      return {
        success: true,
        repoUrl: `https://github.com/${GITHUB_USERNAME}/${name}`,
        cloneUrl: `https://github.com/${GITHUB_USERNAME}/${name}.git`
      }
    } else {
      const error = await response.json()
      return { success: false, error: error.message }
    }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

// Supprimer un repository
export async function deleteGithubRepo(repoName: string): Promise<boolean> {
  try {
    const response = await fetch(`https://api.github.com/repos/${GITHUB_USERNAME}/${repoName}`, {
      method: 'DELETE',
      headers
    })
    return response.status === 204
  } catch {
    return false
  }
}

// Créer ou mettre à jour un fichier
export async function createOrUpdateFile(
  repoName: string,
  filePath: string,
  content: string,
  message: string
): Promise<boolean> {
  try {
    // Vérifier si le fichier existe déjà pour obtenir son SHA
    let sha: string | undefined
    const getResponse = await fetch(
      `https://api.github.com/repos/${GITHUB_USERNAME}/${repoName}/contents/${filePath}`,
      { headers }
    )
    
    if (getResponse.ok) {
      const existing = await getResponse.json()
      sha = existing.sha
    }

    // Créer ou mettre à jour le fichier
    const response = await fetch(
      `https://api.github.com/repos/${GITHUB_USERNAME}/${repoName}/contents/${filePath}`,
      {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message,
          content: Buffer.from(content).toString('base64'),
          sha
        })
      }
    )

    return response.ok
  } catch (error) {
    console.error('Erreur GitHub:', error)
    return false
  }
}

// Pusher plusieurs fichiers d'un coup (via tree et commit)
export async function pushFiles(
  repoName: string,
  files: { path: string; content: string }[],
  commitMessage: string
): Promise<boolean> {
  try {
    // 1. Récupérer la référence de la branche main
    const refResponse = await fetch(
      `https://api.github.com/repos/${GITHUB_USERNAME}/${repoName}/git/ref/heads/main`,
      { headers }
    )
    
    if (!refResponse.ok) {
      // Essayer avec master si main n'existe pas
      const masterRefResponse = await fetch(
        `https://api.github.com/repos/${GITHUB_USERNAME}/${repoName}/git/ref/heads/master`,
        { headers }
      )
      if (!masterRefResponse.ok) {
        console.error('Impossible de trouver la branche principale')
        return false
      }
    }
    
    const refData = await refResponse.json()
    const latestCommitSha = refData.object.sha

    // 2. Récupérer le tree du dernier commit
    const commitResponse = await fetch(
      `https://api.github.com/repos/${GITHUB_USERNAME}/${repoName}/git/commits/${latestCommitSha}`,
      { headers }
    )
    const commitData = await commitResponse.json()
    const baseTreeSha = commitData.tree.sha

    // 3. Créer les blobs pour chaque fichier
    const treeItems = await Promise.all(
      files.map(async (file) => {
        const blobResponse = await fetch(
          `https://api.github.com/repos/${GITHUB_USERNAME}/${repoName}/git/blobs`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({
              content: file.content,
              encoding: 'utf-8'
            })
          }
        )
        const blobData = await blobResponse.json()
        
        return {
          path: file.path,
          mode: '100644' as const,
          type: 'blob' as const,
          sha: blobData.sha
        }
      })
    )

    // 4. Créer un nouveau tree
    const treeResponse = await fetch(
      `https://api.github.com/repos/${GITHUB_USERNAME}/${repoName}/git/trees`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          base_tree: baseTreeSha,
          tree: treeItems
        })
      }
    )
    const treeData = await treeResponse.json()

    // 5. Créer un nouveau commit
    const newCommitResponse = await fetch(
      `https://api.github.com/repos/${GITHUB_USERNAME}/${repoName}/git/commits`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: commitMessage,
          tree: treeData.sha,
          parents: [latestCommitSha]
        })
      }
    )
    const newCommitData = await newCommitResponse.json()

    // 6. Mettre à jour la référence de la branche
    const updateRefResponse = await fetch(
      `https://api.github.com/repos/${GITHUB_USERNAME}/${repoName}/git/refs/heads/main`,
      {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          sha: newCommitData.sha
        })
      }
    )

    return updateRefResponse.ok
  } catch (error) {
    console.error('Erreur push GitHub:', error)
    return false
  }
}

export { GITHUB_USERNAME }
