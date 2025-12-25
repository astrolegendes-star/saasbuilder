# ⚡ SaaSBuilder V2 - Clone Lovable

Crée des SaaS en parlant avec Claude. Exactement comme Lovable mais 100% gratuit.

## ✨ Fonctionnalités

- 📁 **Gestion de projets** - Crée, supprime, organise tes projets
- 📄 **Multi-pages** - Crée plusieurs pages par projet (/, /pricing, /login, etc.)
- 💬 **Chat contextuel** - Claude comprend sur quelle page tu travailles
- 👁️ **Preview live** - Vois ton site en temps réel
- 🗄️ **Base de données** - Claude crée les tables automatiquement
- 🚀 **Publication** - Déploie en un clic (bientôt)

## 🚀 Installation

### Étape 1 : Configurer Supabase

1. Va sur [supabase.com/dashboard](https://supabase.com/dashboard)
2. Ouvre ton projet
3. Va dans **SQL Editor**
4. Copie-colle le contenu de `supabase-schema.sql` et exécute-le
5. Va dans **Settings > API** et copie :
   - Project URL
   - anon public key

### Étape 2 : Créer le repo GitHub

1. Va sur [github.com/new](https://github.com/new)
2. Nom : `saasbuilder-v2`
3. Clique **Create repository**
4. Upload tous les fichiers de ce dossier

### Étape 3 : Déployer sur Vercel

1. Va sur [vercel.com/new](https://vercel.com/new)
2. Importe `saasbuilder-v2`
3. Ajoute les **Environment Variables** :

| Variable | Valeur |
|----------|--------|
| `ANTHROPIC_API_KEY` | sk-ant-... |
| `NEXT_PUBLIC_SUPABASE_URL` | https://xxx.supabase.co |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | eyJxxx... |

4. Clique **Deploy**

## 📖 Comment utiliser

### Créer un projet
1. Clique **"Nouveau Projet"**
2. Donne-lui un nom
3. Tu arrives dans l'éditeur

### Créer des pages
1. Dans la sidebar, tape le chemin (ex: `/pricing`)
2. Clique le bouton **+**
3. La page apparaît dans la liste

### Designer une page
1. Clique sur une page dans la sidebar
2. Dans le chat, décris ce que tu veux :
   - "Crée une landing page avec hero et features"
   - "Ajoute une section pricing avec 3 plans"
   - "Fais un formulaire de contact"
3. Le preview se met à jour en temps réel

### Publier
1. Clique **"Publier"**
2. Ton site est en ligne !

## 🔧 Structure du projet

```
saasbuilder-v2/
├── app/
│   ├── page.tsx              # Page d'accueil (liste projets)
│   ├── projects/
│   │   └── [slug]/
│   │       └── page.tsx      # Éditeur de projet
│   └── api/
│       ├── projects/         # CRUD projets
│       ├── pages/            # CRUD pages
│       ├── chat/             # Communication avec Claude
│       └── publish/          # Publication
├── lib/
│   └── supabase.ts           # Client Supabase
└── supabase-schema.sql       # Schéma de la DB
```

## 💰 Coûts

| Service | Coût |
|---------|------|
| Vercel | Gratuit |
| Supabase | Gratuit (500MB) |
| Claude API | ~0.003€/requête |
| **Total** | ~5-10€/mois |

## 🔮 Roadmap

- [ ] Publication réelle sur Vercel
- [ ] Création automatique de repos GitHub
- [ ] Export du code
- [ ] Templates de départ
- [ ] Collaboration multi-utilisateurs
- [ ] Historique des versions

## 📝 License

MIT - Fais-en ce que tu veux !
