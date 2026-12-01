#!/usr/bin/env node
/**
 * Deploys the "manage-users" Appwrite Function (approve / re-assign / reject accounts).
 *
 *   npm run appwrite:function
 *
 * Needs APPWRITE_API_KEY in .env.local with the scopes: functions.read, functions.write.
 * (Create a short-lived key, run this, then delete the key. The function itself gets its own
 * temporary key with only users.read + users.write while it runs.)
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const FUNCTION_ID = 'manage-users'
const ENTRYPOINT = 'src/main.js'

function loadEnvFile(name) {
  const file = resolve(ROOT, name)
  if (!existsSync(file)) return
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line)
    if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^["']|["']$/g, '')
  }
}
loadEnvFile('.env.local')
loadEnvFile('.env')

const { VITE_APPWRITE_ENDPOINT: endpoint, VITE_APPWRITE_PROJECT_ID: projectId, APPWRITE_API_KEY: apiKey } = process.env
const missing = [['VITE_APPWRITE_ENDPOINT', endpoint], ['VITE_APPWRITE_PROJECT_ID', projectId], ['APPWRITE_API_KEY', apiKey]].filter(([, v]) => !v).map(([k]) => k)
if (missing.length) {
  console.error(`Missing ${missing.join(', ')}. Add them to .env.local (see .env.example).`)
  process.exit(1)
}

const { Client, Functions } = await import('node-appwrite')
const { InputFile } = await import('node-appwrite/file')
const functions = new Functions(new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey))
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

const settings = {
  name: 'Manage users',
  runtime: 'node-22',
  execute: ['users'], // any signed-in user may CALL it; the code itself only serves Super Admins
  timeout: 15,
  logging: true,
  entrypoint: ENTRYPOINT,
  commands: 'npm install',
  scopes: ['users.read', 'users.write'],
}

// 1. create the function (or update it when it exists)
try {
  await functions.get({ functionId: FUNCTION_ID })
  await functions.update({ functionId: FUNCTION_ID, ...settings })
  console.log(`Updated function "${FUNCTION_ID}".`)
} catch (error) {
  if (error?.code !== 404) throw error
  await functions.create({ functionId: FUNCTION_ID, ...settings })
  console.log(`Created function "${FUNCTION_ID}".`)
}

// 2. pack the code (tar ships with Windows 10+, macOS and Linux)
const work = mkdtempSync(join(tmpdir(), 'carevia-fn-'))
const archive = join(work, 'code.tar.gz')
try {
  // Relative archive name + cwd: GNU tar (Git Bash) mistakes "C:\..." in -f for a remote host.
  execFileSync('tar', ['-czf', 'code.tar.gz', '-C', resolve(ROOT, 'functions', FUNCTION_ID), '.'], { cwd: work, stdio: 'inherit' })

  // 3. upload and activate
  const deployment = await functions.createDeployment({
    functionId: FUNCTION_ID,
    code: InputFile.fromPath(archive, 'code.tar.gz'),
    activate: true,
    entrypoint: ENTRYPOINT,
    commands: settings.commands,
  })
  console.log('Uploaded. Waiting for the build...')

  // 4. wait for the build
  let status = 'building'
  for (let attempt = 0; attempt < 90 && status !== 'ready' && status !== 'failed'; attempt += 1) {
    await sleep(2000)
    status = (await functions.getDeployment({ functionId: FUNCTION_ID, deploymentId: deployment.$id })).status
  }
  if (status === 'ready') console.log('\nDone. The function is live. Super Admins can now approve accounts in the app.')
  else {
    console.error(
      status === 'failed'
        ? '\nThe build failed. Open Functions > manage-users > Deployments in the console and read the build log.'
        : '\nTimed out waiting for the build. Check the console.',
    )
    process.exitCode = 1
  }
} finally {
  rmSync(work, { recursive: true, force: true })
}
