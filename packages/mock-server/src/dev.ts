/** mock 백엔드와 앱의 vite 개발 서버를 함께 켠다: `node packages/mock-server/src/dev.ts apps/<앱> [--port 5173]` */
import path from 'node:path'
import { parseArgs } from 'node:util'

import { createServer } from 'vite'

import { startMockServer } from './app.ts'
import { MOCK_ENV, MOCK_ORIGIN } from './config.ts'
import { iamportStub } from './iamport-stub.ts'

const { positionals, values } = parseArgs({ allowPositionals: true, options: { port: { type: 'string' } } })
const [appPath] = positionals
if (!appPath) throw new Error('앱 경로가 필요합니다. 예: apps/pyconkr-2026')

const server = await startMockServer()

Object.assign(process.env, MOCK_ENV)

const vite = await createServer({
  root: path.resolve(appPath),
  plugins: [iamportStub()],
  server: { port: values.port ? Number(values.port) : undefined, proxy: { '/__mock__': MOCK_ORIGIN } },
})
await vite.listen()
vite.printUrls()
vite.bindCLIShortcuts({ print: true })
console.log(`  ➜  mock 백엔드: ${MOCK_ORIGIN} (계정 전환·데이터 초기화)${server ? '' : ' — 이미 켜져 있던 서버를 함께 씁니다'}`)
