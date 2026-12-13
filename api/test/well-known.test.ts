import { exports } from 'cloudflare:workers'
import { describe, expect, it } from 'vitest'

describe('GET /.well-known/assetlinks.json', () => {
  it('names the Android app and its signing certificate', async () => {
    const res = await exports.default.fetch('https://api.test/.well-known/assetlinks.json')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/json')
    const body = (await res.json()) as {
      relation: string[]
      target: { namespace: string; package_name: string; sha256_cert_fingerprints: string[] }
    }[]
    expect(body[0]?.relation).toContain('delegate_permission/common.handle_all_urls')
    expect(body[0]?.target.namespace).toBe('android_app')
    expect(body[0]?.target.package_name).toBe('com.exitapp.mobile')
    for (const fingerprint of body[0]?.target.sha256_cert_fingerprints ?? []) {
      expect(fingerprint).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/)
    }
  })
})
