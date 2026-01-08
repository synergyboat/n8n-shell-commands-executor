# NPM Publishing Checklist

This package is now ready for npm publication. Follow these steps when you're ready to publish.

## Pre-Publication Steps

### 1. Update Repository Information

Before publishing, update the following in `package.json`:

```bash
# Replace 'yourusername' with your actual GitHub username
sed -i '' 's/yourusername/YOUR_GITHUB_USERNAME/g' package.json
```

Or manually update these fields:
- `homepage`: Your GitHub repo URL
- `repository.url`: Your GitHub repo URL  
- `bugs.url`: Your GitHub issues URL

### 2. Create GitHub Repository

```bash
# Initialize git (if not already done)
git init
git add .
git commit -m "Initial commit: n8n Command Executor v0.1.0"

# Create repo on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/n8n-nodes-command-executor.git
git branch -M main
git push -u origin main
```

### 3. Verify Package Contents

```bash
# See what will be published
npm pack --dry-run

# Current package includes:
# - LICENSE
# - README.md
# - dist/ (compiled node files)
# - package.json
```

### 4. Login to npm

```bash
npm login
# Enter your npm username, password, and email
```

### 5. Test the Package Locally (Optional but Recommended)

```bash
# Create a tarball
npm pack

# Install it in a test n8n instance
npm install /path/to/n8n-nodes-command-executor-0.1.0.tgz
```

## Publishing

### Option 1: Direct Publish

```bash
npm publish
```

### Option 2: Using release-it (Recommended)

```bash
npm run release
```

This will:
- Run build
- Run linting
- Create a git tag
- Push to GitHub
- Publish to npm

## Post-Publication

### 1. Verify on npm

Visit: https://www.npmjs.com/package/n8n-nodes-command-executor

### 2. Test Installation

```bash
# In a fresh directory
npm install n8n-nodes-command-executor
```

### 3. Update n8n Community Nodes

Consider submitting your node to the n8n community:
- https://docs.n8n.io/integrations/community-nodes/

## Version Updates

For future releases:

```bash
# Patch release (0.1.0 -> 0.1.1)
npm version patch

# Minor release (0.1.0 -> 0.2.0)
npm version minor

# Major release (0.1.0 -> 1.0.0)
npm version major

# Then publish
npm publish
```

## Package Information

- **Name**: n8n-nodes-command-executor
- **Version**: 0.1.0
- **Size**: ~32.4 KB (packed)
- **License**: MIT
- **Self-Hosted Only**: Yes (not compatible with n8n Cloud)

## Quick Publish Command

Once you've updated the repository URLs:

```bash
npm run build && npm publish
```

## Troubleshooting

### "Package name already exists"
- Choose a different package name in `package.json`
- Try: `n8n-nodes-command-exec` or `@yourname/n8n-nodes-command-executor`

### "Need to authenticate"
- Run `npm login` first

### "Package.json is missing fields"
- Ensure `repository`, `homepage`, and `bugs` are set

---

**Ready to publish!** 🚀

Just update the repository URLs and run `npm publish` when you're ready.
