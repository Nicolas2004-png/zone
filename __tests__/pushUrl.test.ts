import { safePushUrl } from '../src/utils/pushUrl';

const ID = '123e4567-e89b-12d3-a456-426614174000';

describe('safePushUrl', () => {
  it('acepta las rutas conocidas', () => {
    expect(safePushUrl(`/chat/${ID}`)).toBe(`/chat/${ID}`);
    expect(safePushUrl(`/post/${ID}`)).toBe(`/post/${ID}`);
    expect(safePushUrl('/user/ana.perez')).toBe('/user/ana.perez');
    expect(safePushUrl('/settings/verification')).toBe('/settings/verification');
    expect(safePushUrl('/notifications')).toBe('/notifications');
  });
  it('rechaza todo lo demás', () => {
    expect(safePushUrl('/settings/delete-account')).toBeNull();
    expect(safePushUrl('https://malo.com')).toBeNull();
    expect(safePushUrl('/chat/abc')).toBeNull();
    expect(safePushUrl('/user/')).toBeNull();
    expect(safePushUrl(`/chat/${ID}/../x`)).toBeNull();
    expect(safePushUrl(undefined)).toBeNull();
    expect(safePushUrl(5)).toBeNull();
  });
});
