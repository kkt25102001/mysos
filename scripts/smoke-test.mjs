import assert from "node:assert/strict";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";

function extractCookies(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const jar = {};
  for (const item of raw) {
    const [pair] = item.split(";");
    const idx = pair.indexOf("=");
    if (idx > 0) {
      jar[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
    }
  }
  return jar;
}

function cookieHeader(jar) {
  return Object.entries(jar)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

async function run() {
  console.log(`Running AlertRide Smart Emergency QR E2E Smoke Tests against ${BASE_URL}...`);

  // 1. Health & Single ₹349 Plan Check
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert.equal(healthRes.status, 200);

  const siteRes = await fetch(`${BASE_URL}/api/public/site-data`);
  assert.equal(siteRes.status, 200);
  const site = await siteRes.json();
  assert.equal(site.plans.length, 1, "Expected exactly 1 active pricing plan");
  assert.equal(site.plans[0].price_inr, 349, "Expected single plan price ₹349");
  assert.equal(site.plans[0].max_contacts_per_vehicle, 2, "Expected 2 contacts limit");
  assert.equal(site.settings.upi_id, "kktanna2510@okhdfcbank");
  assert.equal(site.settings.support_phone, "9408924916");
  assert.equal(site.settings.office_city, "Dwarka");

  // 2. Unauthorized guards
  const unauthCust = await fetch(`${BASE_URL}/api/customer/dashboard`);
  assert.equal(unauthCust.status, 401);
  const unauthAdmin = await fetch(`${BASE_URL}/api/admin/overview`);
  assert.equal(unauthAdmin.status, 401);

  // 3. Register new customer on ₹349 plan
  const uniqueMobile = `98${String(Date.now()).slice(-8)}`;
  const initialPassword = "StrongPassword123";
  const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      full_name: "Test Driver",
      mobile: uniqueMobile,
      email: `driver.${uniqueMobile}@example.com`,
      password: initialPassword,
      city: "Dwarka",
      state: "Gujarat",
      owner_name: "Test Driver",
      registration_number: "GJ10AB4321",
      model: "Tata Nexon EV",
      vehicle_type: "Electric Vehicle (EV)",
      blood_group: "O+",
      emergency_instructions: "Call spouse first",
      plan_slug: "basic",
      payment_method: "upi",
      transaction_ref: "UTR123456789",
      contacts: [
        { name: "Spouse One", relationship: "Spouse", mobile: "9811111111", priority: 1 },
        { name: "Father Two", relationship: "Father", mobile: "9822222222", priority: 2 },
      ],
    }),
  });
  assert.equal(regRes.status, 201, "Customer registration should succeed");
  const regData = await regRes.json();
  const qrUid = regData.qr_uid;
  const customerJar1 = extractCookies(regRes);
  const customerCsrf1 = regData.csrf_token;

  // 4. Before payment verification, customer dashboard MUST HIDE QR image/URL/UID
  const preDashRes = await fetch(`${BASE_URL}/api/customer/dashboard`, {
    headers: { Cookie: cookieHeader(customerJar1) },
  });
  const preDash = await preDashRes.json();
  assert.equal(preDash.vehicles[0].qr.status, "pending");
  assert.equal(preDash.vehicles[0].qr.qr_uid, null, "QR UID hidden before payment verified");
  assert.equal(preDash.vehicles[0].qr.qr_data_url, "", "QR PNG hidden before payment verified");

  // 5. Multi-browser concurrent login (Browser 2 logs in with +91 prefix while Browser 1 stays logged in!)
  const browser2Login = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: `+91 ${uniqueMobile}`, password: initialPassword }),
  });
  assert.equal(browser2Login.status, 200, "2nd browser login with +91 format must succeed");
  const customerJar2 = extractCookies(browser2Login);
  assert.equal((await (await fetch(`${BASE_URL}/api/auth/me`, { headers: { Cookie: cookieHeader(customerJar1) } })).json()).authenticated, true);
  assert.equal((await (await fetch(`${BASE_URL}/api/auth/me`, { headers: { Cookie: cookieHeader(customerJar2) } })).json()).authenticated, true);

  // 6. Forgot Password flow
  const resetRes = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: uniqueMobile,
      registration_number: "GJ10AB4321",
      contact_mobile: "9811111111",
      new_password: "NewResetPassword456",
    }),
  });
  assert.equal(resetRes.status, 200, "Forgot password reset should succeed");

  const newLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: uniqueMobile, password: "NewResetPassword456" }),
  });
  assert.equal(newLoginRes.status, 200, "Login with new reset password should succeed");
  const newLoginJson = await newLoginRes.json();
  const activeCustomerJar = extractCookies(newLoginRes);
  const activeCsrf = newLoginJson.csrf_token;

  // 7. Admin Login & Approve Order -> Unlocks QR in customer dashboard
  const adminLoginRes = await fetch(`${BASE_URL}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: process.env.ADMIN_DEFAULT_USERNAME || "admin",
      password: process.env.ADMIN_DEFAULT_PASSWORD || "Admin@12345ChangeMe",
    }),
  });
  assert.equal(adminLoginRes.status, 200);
  const adminLoginData = await adminLoginRes.json();
  const adminJar = extractCookies(adminLoginRes);
  const adminCsrf = adminLoginData.csrf_token;

  const ordersData = await (
    await fetch(`${BASE_URL}/api/admin/orders`, { headers: { Cookie: cookieHeader(adminJar) } })
  ).json();
  const targetOrder = ordersData.orders.find((o) => o.order_number === regData.order_number);
  assert.ok(targetOrder);

  const approveRes = await fetch(`${BASE_URL}/api/admin/orders/${targetOrder.id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader(adminJar),
      "x-csrf-token": adminCsrf,
    },
    body: JSON.stringify({ approve_and_activate_qr: true }),
  });
  assert.equal(approveRes.status, 200);

  // 8. After approval, Customer Dashboard reveals QR + public scan works
  const postDash = await (
    await fetch(`${BASE_URL}/api/customer/dashboard`, { headers: { Cookie: cookieHeader(activeCustomerJar) } })
  ).json();
  assert.equal(postDash.vehicles[0].qr.status, "active");
  assert.equal(postDash.vehicles[0].qr.qr_uid, qrUid);
  assert.ok(postDash.vehicles[0].qr.qr_data_url.startsWith("data:image/png;base64,"));

  const activeQr = await (await fetch(`${BASE_URL}/api/public/qr/${qrUid}`)).json();
  assert.equal(activeQr.active, true);
  assert.equal(activeQr.contacts.length, 2);
  assert.equal(activeQr.contacts[0].label, "Primary Number");
  assert.equal(activeQr.contacts[1].label, "Secondary Number");
  assert.equal(activeQr.contacts[0].name, "Spouse One", "Contact name should be shown with Primary Number");
  assert.equal(activeQr.contacts[0].display_number, undefined, "Raw/masked number must not be exposed on scan");

  // 9. Cleanup
  const delRes = await fetch(`${BASE_URL}/api/customer/account`, {
    method: "DELETE",
    headers: { Cookie: cookieHeader(activeCustomerJar), "x-csrf-token": activeCsrf },
  });
  assert.equal(delRes.status, 200);
  assert.ok(customerCsrf1);

  console.log("ALL ALERTRIDE SMOKE TESTS PASSED SUCCESSFULLY!");
}

run().catch((err) => {
  console.error("E2E TEST FAILED:", err);
  process.exit(1);
});
