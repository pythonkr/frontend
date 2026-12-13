/**
 * 공통 — <appDir>/public/.well-known/mdx-components.json 생성기 (root 에서 실행).
 * MUI: 이름+docUrl (props 제외, muiVersion 노출). 커스텀: react-docgen-typescript 로 props 추출.
 * 계약: backend mcp_app/MDX_COMPONENTS_SCHEMA.md.
 * 사용: node scripts/gen-mdx-components.mjs <appDir> [domain]
 *   예: node scripts/gen-mdx-components.mjs apps/pyconkr-2026 2026.pycon.kr
 * TODO: CUSTOM_SOURCES·OVERRIDES 는 앱이 늘면 보강.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, resolve } from 'node:path'

import docgen from 'react-docgen-typescript'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const repoRoot = process.cwd()

const [appDirArg, domain] = process.argv.slice(2)
if (!appDirArg) {
  console.error('usage: node scripts/gen-mdx-components.mjs <appDir> [domain]')
  process.exit(1)
}
const appDir = resolve(repoRoot, appDirArg)
const app = basename(appDir)
const MUI_DOCS_BASE = 'https://mui.com/material-ui/api/'

// 커스텀 컴포넌트 props 출처 (앱 공통)
const CUSTOM_SOURCES = [
  resolve(repoRoot, 'packages/common/src/components/index.ts'),
  resolve(repoRoot, 'packages/common/src/components/mdx-components/index.ts'),
  resolve(repoRoot, 'packages/shop/src/components/common/index.ts'),
  resolve(repoRoot, 'packages/shop/src/components/features/index.ts'),
]

// 앱에서 감싼 래퍼 식별자 → props 출처. import/re-export 별칭은 AST가 원본 이름을 따라가므로 적지 않는다.
// 문자열이면 원본 export 이름. 객체면 { export, omit }: omit 은 래퍼가 내부에서 채워(MDX 작성자가
// 못 바꿈) 노출하면 안 되는 prop 목록, "*" 면 전부 제외(래퍼가 prop 을 받지 않는 경우).
const OVERRIDES = {
  PyConKR2025MobileAccordion: { export: 'MobileAccordion', omit: '*' },
  PyConKR2025MobileCover: { export: 'MobileCover', omit: '*' },
  PyConKR2026SessionList: { export: 'SessionList', omit: ['renderAction'] },
}

const groupOf = (name) => (name.startsWith('Mui__') ? 'mui' : name.startsWith('Common__') ? 'common' : name.startsWith('Shop__') ? 'shop' : 'other')

// Mui__material__AccordionDetails → accordion-details
const muiDocUrl = (name) =>
  `${MUI_DOCS_BASE}${name
    .replace(/^Mui__material__/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()}/`

const fail = (message) => {
  console.error(`[gen-mdx-components] ${message}`)
  process.exit(1)
}

// 레지스트리(앱의 PyConKRMDXComponents 객체)를 TS AST로 읽어 태그명과 값 식별자를 추출한다.
// `...X` 펼침은 import 별칭을 따라가 원본 객체 리터럴을 재귀로 읽으므로 root tsconfig의 paths가 필요하다.
const REGISTRY_FILE = resolve(appDir, 'src/consts/mdx-components.ts')
const REGISTRY_EXPORT = 'PyConKRMDXComponents'

const { config: tsconfig } = ts.readConfigFile(resolve(repoRoot, 'tsconfig.json'), (path) => ts.sys.readFile(path))
const { options: compilerOptions } = ts.parseJsonConfigFileContent(tsconfig, ts.sys, repoRoot)
const program = ts.createProgram([REGISTRY_FILE], compilerOptions)
const checker = program.getTypeChecker()

const unwrap = (node) =>
  ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node) ? unwrap(node.expression) : node
const resolveAlias = (symbol) => (symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol)

const objectLiteralOf = (identifier) => {
  const decl = resolveAlias(checker.getSymbolAtLocation(identifier))?.valueDeclaration
  const init = decl && ts.isVariableDeclaration(decl) && decl.initializer && unwrap(decl.initializer)
  if (!init || !ts.isObjectLiteralExpression(init)) fail(`객체 리터럴을 찾지 못함: ...${identifier.getText()}`)
  return init
}

// valueId: OVERRIDES 조회용 지역 식별자, exportName: import/re-export 별칭을 따라간 원본 이름 (docgen displayName과 대응)
const toEntry = (name, valueNode) => {
  const value = unwrap(valueNode)
  const id = ts.isPropertyAccessExpression(value) ? value.name : value
  if (!ts.isIdentifier(id)) fail(`지원하지 않는 레지스트리 값: ${name}: ${valueNode.getText()}`)
  return { name, valueId: id.text, exportName: resolveAlias(checker.getSymbolAtLocation(id))?.name ?? id.text }
}

const collectEntries = (object, out = new Map()) => {
  for (const prop of object.properties) {
    if (ts.isSpreadAssignment(prop)) collectEntries(objectLiteralOf(unwrap(prop.expression)), out)
    else if (ts.isPropertyAssignment(prop) && !ts.isComputedPropertyName(prop.name))
      out.set(prop.name.text, toEntry(prop.name.text, prop.initializer))
    else if (ts.isShorthandPropertyAssignment(prop)) out.set(prop.name.text, toEntry(prop.name.text, prop.name))
    else fail(`지원하지 않는 레지스트리 속성: ${prop.getText()}`)
  }
  return out
}

const registryDecl = program
  .getSourceFile(REGISTRY_FILE)
  ?.statements.filter(ts.isVariableStatement)
  .flatMap((s) => s.declarationList.declarations)
  .find((d) => d.name.getText() === REGISTRY_EXPORT)
if (!registryDecl) fail(`${REGISTRY_FILE}에서 ${REGISTRY_EXPORT}를 찾지 못함`)
const entries = [...collectEntries(objectLiteralOf(registryDecl.name)).values()]

const isInNodeModules = (fileName) => /node_modules/.test(fileName)

// react-docgen-typescript 기본 옵션 + strict 고정(TS 6부터 기본값이 true라 선택 prop 타입에 `| undefined`가 붙음)
const parser = docgen.withCompilerOptions(
  { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.Latest, esModuleInterop: true, strict: false },
  {
    shouldExtractLiteralValuesFromEnum: true,
    shouldRemoveUndefinedFromOptional: true,
    savePropValueAsString: true,
    // MUI/React/HTML 등 외부에서 상속된 props 제외. parent 가 비어도(누수 케이스) declarations 로 걸러낸다.
    propFilter: (prop) => {
      const decls = prop.declarations ?? []
      if (decls.length > 0 && decls.every((d) => isInNodeModules(d.fileName))) return false
      if (prop.parent && isInNodeModules(prop.parent.fileName)) return false
      return true
    },
  }
)

const docByExport = new Map()
for (const file of CUSTOM_SOURCES) {
  try {
    for (const doc of parser.parse(file)) docByExport.set(doc.displayName, doc)
  } catch (e) {
    console.warn(`[gen-mdx-components] docgen 실패: ${file} — ${e.message}`)
  }
}

const toProps = (props, omit) =>
  Object.entries(props)
    .filter(([propName, p]) => {
      // 래퍼가 내부에서 채우는 prop 제외 ("*" = 전부)
      if (omit === '*' || (Array.isArray(omit) && omit.includes(propName))) return false
      // MDX/CMS 본문에서는 함수를 넘길 수 없으므로 함수형 prop 제외 (예: "(s: SessionSchema) => string")
      if (/=>/.test(p.type?.name ?? '')) return false
      return true
    })
    .map(([name, p]) => ({
      name,
      type: p.type?.name ?? 'unknown',
      required: !!p.required,
      ...(p.defaultValue ? { default: p.defaultValue.value } : {}),
      ...(p.description ? { description: p.description } : {}),
    }))

const components = entries.map(({ name, valueId, exportName: resolvedExport }) => {
  const group = groupOf(name)
  if (group === 'mui') return { name, group, docUrl: muiDocUrl(name) }
  const override = OVERRIDES[valueId]
  const exportName = (typeof override === 'object' ? override.export : override) ?? resolvedExport
  const omit = typeof override === 'object' ? override.omit : undefined
  const doc = docByExport.get(exportName)
  if (!doc) {
    console.warn(`[gen-mdx-components] props 미발견: ${name} (export '${exportName}')`)
    return { name, group }
  }
  return {
    name,
    group,
    ...(doc.description ? { description: doc.description } : {}),
    ...(doc.tags?.example ? { example: doc.tags.example } : {}),
    props: toProps(doc.props, omit),
  }
})

const muiVersion = JSON.parse(readFileSync(require.resolve('@mui/material/package.json'), 'utf8')).version

const manifest = {
  schemaVersion: 1,
  app,
  ...(domain ? { domain } : {}),
  generatedAt: new Date().toISOString(),
  muiVersion,
  muiDocsBaseUrl: MUI_DOCS_BASE,
  components,
}

const outPath = resolve(appDir, 'public/.well-known/mdx-components.json')
mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, JSON.stringify(manifest, null, 2) + '\n')
console.log(`[gen-mdx-components] ${app}: ${components.length} components → ${outPath}`)
