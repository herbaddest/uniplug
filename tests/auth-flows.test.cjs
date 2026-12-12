const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(path, mocks) {
  const source = fs.readFileSync(path, 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const exports = {};
  vm.runInNewContext(js, { exports, require: (name) => mocks[name] ?? require(name), console, process, Request, Response });
  return exports;
}

function actions(auth) {
  return load('src/lib/auth/actions.ts', { '@/lib/supabase/client': { createClient: () => ({ auth }) } });
}

test('a rejected password can be retried without consuming the signup code again', async () => {
  let verifications = 0;
  let updates = 0;
  const api = actions({
    signOut: async () => ({}),
    verifyOtp: async () => { verifications++; return { data: { session: {} }, error: null }; },
    getUser: async () => ({ data: { user: { email: 'buyer@example.com' } } }),
    updateUser: async () => ++updates === 1 ? { error: { code: 'weak_password', message: 'Choose a stronger password' } } : { error: null },
  });
  const first = await api.setPasswordWithCode('signup', 'buyer@example.com', '123456', 'weakpass');
  assert.equal(first.verified, true);
  const second = await api.setPasswordWithCode('signup', 'buyer@example.com', '123456', 'StrongPassword1!', true);
  assert.equal(second.success, true);
  assert.equal(verifications, 1);
});

test('a verified retry cannot change a different signed-in account', async () => {
  let updated = false;
  const api = actions({
    getUser: async () => ({ data: { user: { email: 'other@example.com' } } }),
    updateUser: async () => { updated = true; return { error: null }; },
  });
  const result = await api.setPasswordWithCode('signup', 'buyer@example.com', '123456', 'StrongPassword1!', true);
  assert.equal(result.success, false);
  assert.equal(updated, false);
});

test('verification failures distinguish expired codes from other failures', async () => {
  const api = actions({ signOut: async () => ({}), verifyOtp: async () => ({ data: {}, error: { code: 'otp_expired', status: 403 } }) });
  const result = await api.setPasswordWithCode('signup', 'buyer@example.com', '123456', 'Password1!');
  assert.match(result.error, /already used/);
});

function signup({ existing = null, reserved = true, generate = async () => ({ data: { properties: { email_otp: '123456' } }, error: null }), send = async () => ({ success: true }) } = {}) {
  const admin = { auth: { admin: { generateLink: generate } } };
  return load('src/app/api/auth/signup/route.ts', {
    'next/server': { NextResponse: { json: (body, options) => ({ body, status: options?.status ?? 200 }) } },
    '@/lib/supabase/server': { createAdminClient: () => admin },
    '@/lib/rate-limit': { consumeRateLimit: async () => true, getClientIp: () => 'test' },
    '@/lib/email/resend': { sendCodeEmail: send },
    '@/lib/auth/admin-users': { CODE_COOLDOWN_SECONDS: 60, findAuthUserByEmail: async () => existing, isValidEmail: () => true, normalizeEmail: (s) => s.trim().toLowerCase(), reserveCodeRequest: async () => reserved },
  });
}
const input = { fullName: 'Test Buyer', email: 'buyer@example.com', phone: '0712345678', password: 'StrongPassword1!', acceptedTerms: true };
const request = (body) => new Request('https://example.test/api/auth/signup', { method: 'POST', body: JSON.stringify(body) });

test('signup supplies the chosen password before sending the generated code', async () => {
  let params; let sent;
  const api = signup({ generate: async (p) => { params = p; return { data: { properties: { email_otp: '123456' } }, error: null }; }, send: async (...args) => { sent = args; return { success: true }; } });
  const response = await api.POST(request(input));
  assert.equal(response.status, 200);
  assert.equal(params.password, input.password);
  assert.equal(sent[2], '123456');
});

test('signup does not claim a code was sent during cooldown or a delivery failure', async () => {
  assert.equal((await signup({ reserved: false }).POST(request(input))).status, 429);
  assert.equal((await signup({ send: async () => ({ success: false, error: 'delivery failed' }) }).POST(request(input))).status, 502);
});

test('signup reports a rejected password and confirmed accounts', async () => {
  const weak = signup({ generate: async () => ({ data: {}, error: { code: 'weak_password', message: 'Choose a stronger password', status: 422 } }) });
  assert.equal((await weak.POST(request(input))).status, 400);
  assert.equal((await signup({ existing: { email_confirmed_at: 'now' } }).POST(request(input))).status, 409);
});

test('Google sign-in rejects third-party email claims before account lookup', async () => {
  const old = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = 'test-client';
  let lookedUp = false;
  try {
    const route = load('src/app/api/auth/google/route.ts', {
      'next/server': { NextResponse: { json: (body, options) => ({ body, status: options?.status ?? 200 }) } },
      '@/lib/supabase/server': { createAdminClient: () => ({}), createClient: () => { throw new Error('unexpected session'); } },
      '@/lib/auth/admin-users': { normalizeEmail: (v) => v?.toLowerCase(), isValidEmail: () => true, findAuthUserByEmail: async () => { lookedUp = true; } },
      '@/lib/auth/google-id-token': { verifyGoogleIdToken: async () => ({ sub: 'google-id', email: 'buyer@example.com' }) },
      '@/lib/auth/return-url': { getSafeReturnUrl: () => '/' },
      '@/lib/rate-limit': { consumeRateLimit: async () => true, getClientIp: () => 'test' },
    });
    const result = await route.POST({ cookies: { get: () => ({ value: 'nonce' }) }, json: async () => ({ credential: 'token' }) });
    assert.equal(result.status, 403);
    assert.equal(lookedUp, false);
  } finally {
    if (old === undefined) delete process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    else process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = old;
  }
});

test('contact endpoint refuses suspended buyers and blocked pairs', async () => {
  for (const { suspended, allowed } of [{ suspended: true, allowed: true }, { suspended: false, allowed: false }]) {
    let sellerRead = false;
    const supabase = {
      auth: { getUser: async () => ({ data: { user: { id: 'buyer' } } }) },
      from: (table) => ({ select: () => ({ eq: () => ({ maybeSingle: async () => table === 'profiles'
        ? { data: { phone_number: '0712345678', is_suspended: suspended }, error: null }
        : { data: { seller_id: 'seller' }, error: null } }) }) }),
      rpc: async () => ({ data: allowed, error: null }),
    };
    const admin = { from: () => { sellerRead = true; throw new Error('seller must not be read'); } };
    const route = load('src/app/api/listings/[id]/contact/route.ts', {
      'next/server': { NextResponse: { json: (body, options) => ({ body, status: options?.status ?? 200 }) } },
      '@/lib/supabase/server': { createClient: async () => supabase, createAdminClient: () => admin },
      '@/lib/rate-limit': { consumeRateLimit: async () => true },
      '@/lib/contact/listing-contact': load('src/lib/contact/listing-contact.ts', { './phone': load('src/lib/contact/phone.ts', {}) }),
    });
    const result = await route.GET({}, { params: Promise.resolve({ id: 'listing' }) });
    assert.equal(result.status, 403);
    assert.equal(sellerRead, false);
  }
});

test('upload signing rejects suspended accounts and enforces limits', async () => {
  for (const { suspended, allowed, expected } of [{ suspended: true, allowed: true, expected: 403 }, { suspended: false, allowed: false, expected: 429 }]) {
    let signed = false;
    const route = load('src/app/api/upload/presigned/route.ts', {
      'next/server': { NextResponse: { json: (body, options) => ({ body, status: options?.status ?? 200 }) } },
      '@aws-sdk/client-s3': { PutObjectCommand: class {} },
      '@aws-sdk/s3-request-presigner': { getSignedUrl: async () => { signed = true; return 'url'; } },
      '@/lib/supabase/server': {
        createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: 'user' } } }) } }),
        createAdminClient: () => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { is_suspended: suspended }, error: null }) }) }) }) }),
      },
      '@/lib/rate-limit': { consumeRateLimit: async () => allowed },
      '@/lib/r2/client': { getR2Client: () => ({}), getR2Bucket: () => 'bucket', getImageUrl: () => 'image' },
    });
    const result = await route.POST(new Request('https://example.test/upload', { method: 'POST', body: JSON.stringify({ contentType: 'image/webp', size: 10 }) }));
    assert.equal(result.status, expected);
    assert.equal(signed, false);
  }
});

test('WhatsApp numbers use the international Kenyan format and reject malformed inputs', () => {
  const { whatsappDigits } = load('src/lib/contact/phone.ts', {});
  assert.equal(whatsappDigits('0712 345 678'), '254712345678');
  assert.equal(whatsappDigits('+254 712 345678'), '254712345678');
  assert.equal(whatsappDigits('00254712345678'), '254712345678');
  assert.equal(whatsappDigits('078'), null);
  assert.equal(whatsappDigits('+2540712345678'), null);
  assert.equal(whatsappDigits('0712 345 678 ext 22'), null);
});

test('contact endpoint only reveals the numbers the seller opted into', async () => {
  const numberTools = load('src/lib/contact/phone.ts', {});
  const cases = [
    { wa: true, calls: false, whatsapp: '254712345678', phone: null },
    { wa: false, calls: true, whatsapp: null, phone: '0700000000' },
    { wa: true, calls: true, whatsapp: '254712345678', phone: '0700000000' },
    { wa: false, calls: false, status: 404 },
    { wa: false, calls: false, listing: true, whatsapp: '254712345678', phone: '0700000000' },
  ];
  for (const c of cases) {
    const buyer = { auth: { getUser: async () => ({ data: { user: { id: 'buyer' } } }) },
      from: (table) => ({ select: () => ({ eq: () => ({ maybeSingle: async () => table === 'profiles'
        ? { data: { phone_number: '0712345678', is_suspended: false }, error: null }
        : { data: { seller_id: 'seller', show_contact_directly: c.listing }, error: null } }) }) }),
      rpc: async () => ({ data: true, error: null }),
    };
    const seller = { whatsapp_number: '0712345678', allow_whatsapp: c.wa, phone_number: '0700000000', allow_phone_calls: c.calls, is_suspended: false };
    const admin = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: seller, error: null }) }) }) }) };
    const route = load('src/app/api/listings/[id]/contact/route.ts', {
      'next/server': { NextResponse: { json: (body, options) => ({ body, status: options?.status ?? 200, headers: options?.headers }) } },
      '@/lib/supabase/server': { createClient: async () => buyer, createAdminClient: () => admin },
      '@/lib/rate-limit': { consumeRateLimit: async () => true },
      '@/lib/contact/listing-contact': load('src/lib/contact/listing-contact.ts', { './phone': numberTools }),
    });
    const result = await route.GET({}, { params: Promise.resolve({ id: 'listing' }) });
    assert.equal(result.status, c.status ?? 200);
    if (!c.status) {
      assert.equal(result.body.whatsapp, c.whatsapp);
      assert.equal(result.body.phone, c.phone);
      assert.equal(result.headers['Cache-Control'], 'no-store');
    }
  }
});


test('listing-specific sharing can use the profile phone for WhatsApp without changing account-wide settings', () => {
  const util = load('src/lib/contact/listing-contact.ts', { './phone': load('src/lib/contact/phone.ts', {}) });
  const seller = { phone_number: '0712345678', whatsapp_number: null, allow_whatsapp: false, allow_phone_calls: false };
  const off = util.listingContact(seller, false);
  assert.equal(off.whatsapp, null);
  assert.equal(off.phone, null);
  const on = util.listingContact(seller, true);
  assert.equal(on.whatsapp, '254712345678');
  assert.equal(on.phone, '0712345678');
});
