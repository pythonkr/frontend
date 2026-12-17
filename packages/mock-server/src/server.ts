import { startMockServer } from './app.ts'
import { MOCK_ORIGIN } from './config.ts'

const server = await startMockServer()
console.log(server ? `mock 백엔드: ${MOCK_ORIGIN} (계정 전환·데이터 초기화)` : `mock 백엔드가 이미 ${MOCK_ORIGIN}에 켜져 있습니다.`)
