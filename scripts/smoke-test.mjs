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
  console.log(`Running Smart Emergency QR E2E Smoke Tests against ${BASE_URL}...`);

  // 1. Health & Public Data
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.status, "ok");

  const siteRes = await fetch(`${BASE_URL}/api/public/site-data`);
  assert.equal(siteRes.status, 200);
  const site = await siteRes.json();
  assert.ok(site.plans.length >= 3, "Expected at least 3 plans");

  // 2. Unauthorized guards
  const unauthCust = await fetch(`${BASE_URL}/api/customer/dashboard`);
  assert.equal(unauthCust.status, 401);
  const unauthAdmin = await fetch(`${BASE_URL}/api/admin/overview`);
  assert.equal(unauthAdmin.status, 401);

  // 3. Register new customer on Family Plan with SAFE50 coupon
  const uniqueMobile = `98${String(Date.now()).slice(-8)}`;
  const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      full_name: "Test Driver",
      mobile: uniqueMobile,
      email: `driver.${uniqueMobile}@example.com`,
      password: "StrongPassword123",
      city: "Pune",
      state: "Maharashtra",
      owner_name: "Test Driver",
      registration_number: "MH12AB4321",
      model: "Tata Nexon EV",
      vehicle_type: "Electric Vehicle (EV)",
      blood_group: "O+",
      emergency_instructions: "Call spouse first",
      plan_slug: "family",
      payment_method: "upi",
      transaction_ref: "UTR123456789",
      coupon_code: "SAFE50",
      contacts: [
        { name: "Spouse One", relationship: "Spouse", mobile: "9811111111", priority: 1 },
        { name: "Father Two", relationship: "Father", mobile: "9822222222", priority: 2 },
      ],
      visibility: {
        show_owner_name: true,
        show_vehicle_number: true,
        show_phone_numbers: true,
        mask_phone_digits: false,
        show_whatsapp_buttons: true,
        show_blood_group: true,
        show_city_state: true,
      },
    }),
  });
  assert.equal(regRes.status, 201, "Customer registration should succeed");
  const regData = await regRes.json();
  const qrUid = regData.qr_uid;
  assert.ok(qrUid.startsWith("KT"), "QR UID should start with KT");
  const customerJar = extractCookies(regRes);
  const customerCsrf = regData.csrf_token;

  // 4. Before Admin Approval, public QR API must show inactive/pending and NO contacts
  const pendingQrRes = await fetch(`${BASE_URL}/api/public/qr/${qrUid}`);
  assert.equal(pendingQrRes.status, 200);
  const pendingQr = await pendingQrRes.json();
  assert.equal(pendingQr.active, false);
  assert.equal(pendingQr.contacts, undefined);

  // 5. Admin Login & Approve Order
  const adminLoginRes = await fetch(`${BASE_URL}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identifier: process.env.ADMIN_DEFAULT_USERNAME || "admin",
      password: process.env.ADMIN_DEFAULT_PASSWORD || "Admin@12345ChangeMe",
    }),
  });
  assert.equal(adminLoginRes.status, 200, "Admin login should succeed");
  const adminLoginData = await adminLoginRes.json();
  const adminJar = extractCookies(adminLoginRes);
  const adminCsrf = adminLoginData.csrf_token;

  const ordersRes = await fetch(`${BASE_URL}/api/admin/orders`, {
    headers: { Cookie: cookieHeader(adminJar) },
  });
  const ordersData = await ordersRes.json();
  const targetOrder = ordersData.orders.find((o) => o.order_number === regData.order_number);
  assert.ok(targetOrder, "Registered order should appear in admin orders");

  const approveRes = await fetch(`${BASE_URL}/api/admin/orders/${targetOrder.id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader(adminJar),
      "x-csrf-token": adminCsrf,
    },
    body: JSON.stringify({ approve_and_activate_qr: true }),
  });
  assert.equal(approveRes.status, 200, "Admin order approval should succeed");

  // 6. After Approval, public QR profile must be active, expose permitted fields, and NOT expose email/password
  const activeQrRes = await fetch(`${BASE_URL}/api/public/qr/${qrUid}`);
  assert.equal(activeQrRes.status, 200);
  const activeQr = await activeQrRes.json();
  assert.equal(activeQr.active, true);
  assert.equal(activeQr.owner_name, "Test Driver");
  assert.equal(activeQr.email, undefined);
  assert.equal(activeQr.password_hash, undefined);
  assert.equal(activeQr.contacts.length, 2);

  // 7. Customer updates contacts & visibility (mask phone, hide owner name), QR UID remains unchanged
  const dashRes = await fetch(`${BASE_URL}/api/customer/dashboard`, {
    headers: { Cookie: cookieHeader(customerJar) },
  });
  const dash = await dashRes.json();
  assert.ok(dash.scanLogs.length >= 1, "Scan should be logged in customer dashboard");
  const vehicleId = dash.vehicles[0].id;

  const updateContactsRes = await fetch(`${BASE_URL}/api/customer/vehicles/${vehicleId}/contacts`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader(customerJar),
      "x-csrf-token": customerCsrf,
    },
    body: JSON.stringify({
      contacts: [
        { name: "Updated Primary", relationship: "Brother", mobile: "9899999999", priority: 1 },
      ],
    }),
  });
  assert.equal(updateContactsRes.status, 200);

  const updateVisRes = await fetch(`${BASE_URL}/api/customer/profile`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader(customerJar),
      "x-csrf-token": customerCsrf,
    },
    body: JSON.stringify({
      full_name: "Test Driver",
      city: "Pune",
      state: "Maharashtra",
      email: `driver.${uniqueMobile}@example.com`,
      visibility: {
        show_owner_name: false,
        show_vehicle_number: true,
        show_phone_numbers: true,
        mask_phone_digits: true,
        show_whatsapp_buttons: true,
        show_blood_group: true,
        show_city_state: true,
      },
    }),
  });
  assert.equal(updateVisRes.status, 200);

  const reScanRes = await fetch(`${BASE_URL}/api/public/qr/${qrUid}`);
  const reScan = await reScanRes.json();
  assert.equal(reScan.owner_name, null, "Hidden owner name must not appear");
  assert.equal(reScan.contacts[0].name, "Updated Primary");
  assert.equal(reScan.contacts[0].display_number, "******9999");

  // 8. Pre-Printed QR Sticker Inventory Workflow
  const bulkGenRes = await fetch(`${BASE_URL}/api/admin/inventory/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader(adminJar),
      "x-csrf-token": adminCsrf,
    },
    body: JSON.stringify({ quantity: 2, batch_code: "TEST-BATCH-1" }),
  });
  assert.equal(bulkGenRes.status, 201, "Bulk sticker generation should succeed");
  const bulkGen = await bulkGenRes.json();
  assert.equal(bulkGen.stickers.length, 2);
  const sticker1 = bulkGen.stickers[0];
  const sticker2 = bulkGen.stickers[1];

  // 8a. Before activation, public QR API indicates needs_activation = true
  const preScanRes = await fetch(`${BASE_URL}/api/public/qr/${sticker1.qr_uid}`);
  const preScan = await preScanRes.json();
  assert.equal(preScan.needs_activation, true);

  // 8b. Wrong PIN rejected, valid PIN returns activation token
  const badPinRes = await fetch(`${BASE_URL}/api/public/qr/${sticker1.qr_uid}/verify-pin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: "WRONGPIN" }),
  });
  assert.equal(badPinRes.status, 401);

  const goodPinRes = await fetch(`${BASE_URL}/api/public/qr/${sticker1.qr_uid}/verify-pin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: sticker1.activation_pin }),
  });
  assert.equal(goodPinRes.status, 200);
  const pinData = await goodPinRes.json();

  // 8c. Activate sticker1 with new customer + vehicle + contacts
  const invMobile = `97${String(Date.now()).slice(-8)}`;
  const actRes = await fetch(`${BASE_URL}/api/public/qr/${sticker1.qr_uid}/activate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      activation_token: pinData.activation_token,
      mode: "new",
      full_name: "Sticker Buyer",
      mobile: invMobile,
      password: "StickerPassword123",
      city: "Mumbai",
      state: "Maharashtra",
      owner_name: "Sticker Buyer",
      registration_number: "MH01XY9876",
      model: "Maruti Swift",
      vehicle_type: "Hatchback",
      contacts: [{ name: "Mom", relationship: "Mother", mobile: "9833333333", priority: 1 }],
    }),
  });
  assert.equal(actRes.status, 200, "Sticker activation should succeed");
  const actJar = extractCookies(actRes);

  // 8d. Same permanent QR URL now returns active emergency profile
  const postScanRes = await fetch(`${BASE_URL}/api/public/qr/${sticker1.qr_uid}`);
  const postScan = await postScanRes.json();
  assert.equal(postScan.active, true);
  assert.equal(postScan.registration_number, "MH01XY9876");

  // 8e. Duplicate PIN / QR reuse must fail
  const dupPinRes = await fetch(`${BASE_URL}/api/public/qr/${sticker1.qr_uid}/verify-pin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: sticker1.activation_pin }),
  });
  assert.equal(dupPinRes.status, 409);

  // 8f. Admin CSV export works
  const invCsvRes = await fetch(`${BASE_URL}/api/admin/inventory/export`, {
    headers: { Cookie: cookieHeader(adminJar) },
  });
  assert.equal(invCsvRes.status, 200);

  // Cleanup sticker buyer & test customer
  const actMeRes = await fetch(`${BASE_URL}/api/auth/me`, {
    headers: { Cookie: cookieHeader(actJar) },
  });
  const actMe = await actMeRes.json();
  await fetch(`${BASE_URL}/api/customer/account`, {
    method: "DELETE",
    headers: { Cookie: cookieHeader(actJar), "x-csrf-token": actMe.csrf_token },
  });
  assert.ok(sticker2.qr_uid.startsWith("KT"));

  // 9. Delete test customer account for clean cleanup
  const delRes = await fetch(`${BASE_URL}/api/customer/account`, {
    method: "DELETE",
    headers: {
      Cookie: cookieHeader(customerJar),
      "x-csrf-token": customerCsrf,
    },
  });
  assert.equal(delRes.status, 200);

  console.log("ALL E2E SMOKE TESTS PASSED SUCCESSFULLY!");
}

run().catch((err) => {
  console.error("E2E TEST FAILED:", err);
  process.exit(1);
});
