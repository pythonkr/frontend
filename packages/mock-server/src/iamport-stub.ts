import type { Plugin } from 'vite'

/** 브라우저에서 실행되는 가짜 PortOne SDK. 결제를 고르면 PortOne 대신 mock 서버의 결제 웹훅을 부른다. */
const STUB_SCRIPT = `
window.IMP = {
  init() {},
  request_pay(params, callback) {
    const dialog = document.createElement('dialog')
    dialog.style.cssText = 'padding:24px;border:0;border-radius:12px;font-family:system-ui;min-width:280px'
    dialog.setAttribute('aria-label', 'mock 결제창')
    const title = document.createElement('h2')
    title.textContent = 'mock 결제창'
    const summary = document.createElement('p')
    summary.textContent = params.name + ' · ' + Number(params.amount).toLocaleString('ko-KR') + '원'
    const finish = async (success) => {
      dialog.close()
      dialog.remove()
      const imp_uid = 'imp_mock_' + Date.now()
      if (success) {
        await fetch('/v1/shop/payment-histories/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imp_uid, merchant_uid: params.merchant_uid, status: 'paid' }),
        })
      }
      callback?.({ success, imp_uid, merchant_uid: params.merchant_uid, error_msg: success ? undefined : 'mock: 결제를 취소했습니다.' })
    }
    const button = (label, success) => {
      const element = document.createElement('button')
      element.textContent = label
      element.style.cssText = 'margin-right:8px;padding:8px 16px'
      element.onclick = () => finish(success)
      return element
    }
    dialog.oncancel = (event) => {
      event.preventDefault()
      finish(false)
    }
    dialog.append(title, summary, button('결제 성공', true), button('결제 실패', false))
    document.body.append(dialog)
    dialog.showModal()
  },
}
`

export const iamportStub = (): Plugin => ({
  name: 'pyconkr-mock:iamport',
  transformIndexHtml: (html) => html.replace(/<script src="https:\/\/cdn\.iamport\.kr[^"]*"><\/script>/, () => `<script>${STUB_SCRIPT}</script>`),
})
