import { test } from '@japa/runner'

import MagicLinkNotification from '#auth/mails/magic_link_notification'

const translations = {
  subject: 'Your link',
  title: 'Sign in',
  subtitle: 'Click below',
  actionBtn: 'Sign in',
  defaultMessage: 'Ignore if not you',
}

test.group('MagicLinkNotification', () => {
  test('envia para o email com um link assinado para a pagina de confirmacao', async ({
    assert,
  }) => {
    const notification = new MagicLinkNotification('ana@example.test', 'tok123', translations)

    await notification.buildWithContents()

    notification.message.assertTo('ana@example.test')
    notification.message.assertSubject('Your link')
    const html = notification.message.toJSON().message.html as string
    assert.match(html, /\/login\/link\/tok123\?signature=/)
    assert.notInclude(html, 'undefined')
    assert.include(html, '/mail/hero.jpg')
  })
})
