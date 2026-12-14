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
    // Only the release key (D-055): the Expo debug keystore is public, so its fingerprint must not vouch for us.
    expect(body[0]?.target.sha256_cert_fingerprints).toEqual([
      '99:9D:D9:DA:72:DF:D6:17:72:35:D1:3A:CE:41:03:37:C6:FD:DC:5E:9F:25:7E:3E:8D:60:89:30:64:9D:12:8B',
    ])
  })
})
