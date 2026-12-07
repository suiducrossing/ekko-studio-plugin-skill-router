import { createHash } from 'node:crypto'
import { lstat, readdir, readFile, readlink, realpath, stat } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { AGENT_KEYS, CODING_AGENT_KEYS, normalizeScope, trimText } from './paths.mjs'

const ALL_ROOT_KEYS = ['hermes', 'agents', ...CODING_AGENT_KEYS]

const IGNORED_DIRS = new Set(['.git', '.system', '.cache', 'node_modules', '__pycache__', '.DS_Store'])

async function fileExists(targetPath) {
  try {
    const info = await stat(targetPath)
    return info.isFile()
  } catch {
    return false
  }
}

async function resolveSkillMd(dirPath) {
  const direct = join(dirPath, 'SKILL.md')
  if (await fileExists(direct)) return direct
  const lower = join(dirPath, 'skill.md')
  if (await fileExists(lower)) return lower
  return null
}

export function parseFrontmatter(markdown) {
  const result = {
    name: '',
    description: '',
    author: '',
    declaredScope: null,
    bodyPreview: '',
  }
  if (typeof markdown !== 'string' || !markdown.trim()) return result

  let body = markdown
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (match) {
    const fm = match[1]
    body = markdown.slice(match[0].length)
    const lines = fm.split(/\r?\n/)
    let activeArrayKey = null
    const arrayValues = {}

    for (const line of lines) {
      if (!line.trim() || line.trim().startsWith('#')) continue
      const itemMatch = line.match(/^\s*-\s+(.+?)\s*$/)
      if (itemMatch && activeArrayKey) {
        const cleaned = itemMatch[1].replace(/^['"]|['"]$/g, '').trim()
        if (cleaned) arrayValues[activeArrayKey].push(cleaned)
        continue
      }
      const kvMatch = line.match(/^\s*([A-Za-z0-9_-]+)\s*:\s*(.*)$/)
      if (!kvMatch) {
        activeArrayKey = null
        continue
      }
      const key = kvMatch[1].toLowerCase()
      const rawVal = kvMatch[2].trim()
      if (!rawVal) {
        activeArrayKey = key
        arrayValues[key] = arrayValues[key] || []
        continue
      }
      activeArrayKey = null
      const unquoted = rawVal.replace(/^['"]|['"]$/g, '').trim()
      if (key === 'name' && !result.name) result.name = unquoted
      else if (key === 'description' && !result.description) result.description = unquoted
      else if (key === 'author' && !result.author) result.author = unquoted
      else if (key === 'scope' || key === 'skill_scope' || key === 'router_scope') {
        result.declaredScope = normalizeScope(unquoted)
      } else if (key === 'agents' || key === 'targets') {
        const inline = rawVal.replace(/^\[|\]$/g, '').split(',').map(v => v.replace(/^['"]|['"]$/g, '').trim()).filter(Boolean)
        arrayValues[key] = inline
      }
    }

    if (!result.declaredScope) {
      const agents = arrayValues.agents || arrayValues.targets || []
      if (agents.length > 0) {
        const mapped = new Set(agents.map(normalizeScope).filter(Boolean))
        if (mapped.has('shared') || mapped.size >= 2) result.declaredScope = 'shared'
        else if (mapped.size === 1) result.declaredScope = [...mapped][0]
      }
    }
  }

  if (!result.description) {
    const firstParagraph = body
      .split(/\r?\n/)
      .map(line => line.trim())
      .find(line => line && !line.startsWith('#') && !line.startsWith('```'))
    if (firstParagraph) result.description = firstParagraph
  }

  result.description = trimText(result.description, 900)
  result.bodyPreview = trimText(`${result.name}\n${result.description}\n${body.slice(0, 1800)}`, 2200)
  return result
}

async function readSkillMeta(dirPath) {
  const mdPath = await resolveSkillMd(dirPath)
  if (!mdPath) {
    return {
      hasSkillMd: false,
      description: '',
      author: '',
      declaredScope: null,
      contentHash: '',
      bodyPreview: '',
    }
  }
  const content = await readFile(mdPath, 'utf8')
  const parsed = parseFrontmatter(content)
  const contentHash = createHash('sha256').update(content).digest('hex')
  return {
    hasSkillMd: true,
    description: parsed.description,
    author: parsed.author,
    declaredScope: parsed.declaredScope,
    contentHash,
    bodyPreview: parsed.bodyPreview,
  }
}

async function resolveLinkTarget(linkPath) {
  const raw = await readlink(linkPath)
  return isAbsolute(raw) ? resolve(raw) : resolve(dirname(linkPath), raw)
}

async function scanDirectory(rootKey, rootPath, currentDir, depth, maxDepth, entries) {
  let dirents
  try {
    dirents = await readdir(currentDir, { withFileTypes: true })
  } catch {
    return
  }

  for (const dirent of dirents) {
    if (IGNORED_DIRS.has(dirent.name) || dirent.name.startsWith('.')) continue
    const fullPath = join(currentDir, dirent.name)
    let linkStat
    try {
      linkStat = await lstat(fullPath)
    } catch {
      continue
    }

    if (linkStat.isSymbolicLink()) {
      const targetPath = await resolveLinkTarget(fullPath)
      let realTarget = targetPath
      let targetValid = false
      try {
        const targetStat = await stat(fullPath)
        if (targetStat.isDirectory()) {
          realTarget = await realpath(fullPath)
          targetValid = true
        }
      } catch {
        targetValid = false
      }
      entries.push({
        rootKey,
        name: dirent.name,
        entryPath: fullPath,
        relativePath: relative(rootPath, fullPath).split(sep).join('/'),
        kind: targetValid ? 'symlink' : 'broken_symlink',
        targetPath: realTarget,
        rawTargetPath: targetPath,
      })
      continue
    }

    if (!linkStat.isDirectory()) continue

    const mdPath = await resolveSkillMd(fullPath)
    if (mdPath) {
      entries.push({
        rootKey,
        name: dirent.name,
        entryPath: fullPath,
        relativePath: relative(rootPath, fullPath).split(sep).join('/'),
        kind: 'physical',
        targetPath: await realpath(fullPath).catch(() => resolve(fullPath)),
        rawTargetPath: resolve(fullPath),
      })
      continue
    }

    if (depth < maxDepth) {
      await scanDirectory(rootKey, rootPath, fullPath, depth + 1, maxDepth, entries)
    }
  }
}

function classifySourceRoot(sourcePath, roots) {
  if (!sourcePath) return 'missing'
  const normalized = resolve(sourcePath)
  for (const key of ALL_ROOT_KEYS) {
    if (!roots[key]) continue
    const root = resolve(roots[key])
    if (normalized === root || normalized.startsWith(`${root}${sep}`)) return key
  }
  return 'external'
}

async function collectSkillDirNames(rootDir, depth, maxDepth, outSet) {
  if (depth > maxDepth) return
  let dirents
  try {
    dirents = await readdir(rootDir, { withFileTypes: true })
  } catch {
    return
  }
  for (const dirent of dirents) {
    if (IGNORED_DIRS.has(dirent.name) || dirent.name.startsWith('.')) continue
    if (!dirent.isDirectory()) continue
    const full = join(rootDir, dirent.name)
    if (await resolveSkillMd(full)) {
      outSet.add(dirent.name)
    } else if (depth < maxDepth) {
      await collectSkillDirNames(full, depth + 1, maxDepth, outSet)
    }
  }
}

async function loadHermesBundledNames(hermesSkillsRoot, hermesBaseHome = '') {
  const names = new Set()
  try {
    const manifestText = await readFile(join(hermesSkillsRoot, '.bundled_manifest'), 'utf8')
    for (const line of manifestText.split(/\r?\n/)) {
      const name = line.split(':')[0]?.trim()
      if (name) names.add(name)
    }
  } catch {}

  try {
    const raw = JSON.parse(await readFile(join(hermesSkillsRoot, '.webui-managed-skills.json'), 'utf8'))
    const obj = raw?.skills && typeof raw.skills === 'object' ? raw.skills : raw
    if (obj && typeof obj === 'object') {
      for (const key of Object.keys(obj)) names.add(key)
    }
  } catch {}

  const candidateHomes = [...new Set([dirname(resolve(hermesSkillsRoot)), hermesBaseHome ? resolve(hermesBaseHome) : ''].filter(Boolean))]
  for (const hHome of candidateHomes) {
    await collectSkillDirNames(join(hHome, 'hermes-agent', 'skills'), 0, 3, names)
    await collectSkillDirNames(join(hHome, 'hermes-agent', 'optional-skills'), 0, 3, names)
  }
  return names
}

export async function scanAllRoots(roots, options = {}) {
  const bundledNames = await loadHermesBundledNames(roots.hermes, options.hermesBaseHome)
  const rawEntries = []
  await scanDirectory('hermes', roots.hermes, roots.hermes, 0, 3, rawEntries)
  for (const key of ['agents', ...CODING_AGENT_KEYS]) {
    if (roots[key]) await scanDirectory(key, roots[key], roots[key], 0, 1, rawEntries)
  }

  const byName = new Map()
  for (const entry of rawEntries) {
    if (!byName.has(entry.name)) byName.set(entry.name, [])
    byName.get(entry.name).push(entry)
  }

  const skills = new Map()
  const rootOrder = ALL_ROOT_KEYS

  for (const [name, list] of [...byName.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    // Pick canonical physical source in priority order: hermes -> agents -> agy -> codex -> valid symlink target
    let canonical = null
    for (const rootKey of rootOrder) {
      const hit = list.find(e => e.rootKey === rootKey && e.kind === 'physical')
      if (hit) {
        canonical = hit
        break
      }
    }
    if (!canonical) {
      canonical = list.find(e => e.kind === 'symlink') || null
    }

    const sourcePath = canonical ? canonical.targetPath : ''
    const sourceRoot = classifySourceRoot(sourcePath, roots)
    let relativePath = canonical ? canonical.relativePath : name
    if (sourcePath && sourceRoot !== 'external' && sourceRoot !== 'missing') {
      relativePath = relative(roots[sourceRoot], sourcePath).split(sep).join('/')
    }

    const meta = sourcePath
      ? await readSkillMeta(sourcePath)
      : { hasSkillMd: false, description: '', author: '', declaredScope: null, contentHash: '', bodyPreview: '' }

    const entriesByRoot = Object.fromEntries(ALL_ROOT_KEYS.map(k => [k, []]))
    for (const entry of list) {
      if (entriesByRoot[entry.rootKey]) entriesByRoot[entry.rootKey].push(entry)
    }

    const brokenEntry = list.find(e => e.kind === 'broken_symlink') || null
    const isOfficialAuthor = /^hermes\s+agent$/i.test(meta.author || '')
    const bundled = sourceRoot === 'hermes' && (bundledNames.has(name) || isOfficialAuthor)

    skills.set(name, {
      name,
      sourcePath,
      sourceRoot,
      relativePath,
      hasSkillMd: meta.hasSkillMd,
      description: meta.description,
      author: meta.author,
      bundled,
      declaredScope: meta.declaredScope,
      contentHash: meta.contentHash,
      bodyPreview: meta.bodyPreview,
      entriesByRoot,
      brokenLinkPath: brokenEntry ? brokenEntry.entryPath : '',
      brokenTarget: brokenEntry ? brokenEntry.rawTargetPath : '',
    })
  }

  return skills
}
