const { test, expect } = require('@playwright/test');
const pages = ['index.html','shop.html','category.html','product.html','cart.html','checkout.html','login.html','account.html','orders.html','wishlist.html','search.html','services.html','service-request.html','service-tracking.html','admin-service-requests.html','admin-reviews.html','about.html','contact.html','faq.html'];

test('all pages load with Persian RTL and shared header/footer', async ({ page }) => {
  for (const path of pages) {
    await page.goto('/' + path);
    await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('.site-shell-header')).toBeVisible();
    await expect(page.locator('.site-shell-footer')).toBeAttached();
    await expect(page).toHaveTitle(/.+/);
  }
});

test('mobile navigation opens and closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/index.html');
  const toggle = page.locator('.site-shell-toggle');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#site-shell-mobile-menu')).toHaveClass(/is-open/);
  await page.locator('#site-shell-mobile-menu a[href="shop.html"]').click();
  await expect(page).toHaveURL(/shop\.html$/);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('product cards open details; favorites and cart work', async ({ page }) => {
  await page.goto('/shop.html');
  await page.locator('.product-card[data-product-id="purifier-6-stage"]').click();
  await expect(page).toHaveURL(/product\.html\?id=purifier-6-stage/);
  await expect(page.locator('#productName')).toContainText('شش مرحله‌ای');
  await expect(page.getByText('بازگشت به فروشگاه')).toHaveCount(0);
  await page.locator('#favProduct').click();
  await expect(page.locator('#favProduct')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#addProductCart').click();
  await page.goto('/cart.html');
  await expect(page.locator('#cartItems .cart-item')).toHaveCount(1);
  await page.locator('#couponInput').fill('ABAN10');
  await page.locator('#applyCoupon').click();
  await expect(page.locator('#couponMessage')).toContainText('۱۰ درصد');
  await expect(page.locator('#discountLine')).toBeVisible();
  await page.locator('#checkoutLink').click();
  await expect(page).toHaveURL(/checkout\.html$/);
  await page.locator('[name="name"]').fill('کاربر آزمایشی');
  await page.locator('[name="phone"]').fill('09120000000');
  await page.locator('[name="city"]').fill('قم');
  await page.locator('[name="address"]').fill('نشانی آزمایشی');
  await page.locator('[data-demo-form="checkout"] button[type="submit"]').click();
  await expect(page).toHaveURL(/orders\.html$/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('aban_demo_orders') || '[]').length)).toBe(1);
});

test('service request saves a demo record and Persian date, then can be tracked', async ({ page }) => {
  await page.goto('/service-request.html');
  await page.locator('[name="brand"]').fill('CCK');
  await page.locator('[name="model"]').fill('RO-6');
  await page.locator('[name="customerName"]').fill('کاربر آزمایشی');
  await page.locator('[name="phone"]').fill('09120000000');
  await page.locator('[name="province"]').fill('قم');
  await page.locator('[name="city"]').fill('قم');
  await page.locator('[name="address"]').fill('نشانی آزمایشی');
  await page.locator('#requestForm button[type="submit"]').click();
  await expect(page.locator('#result')).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('aban_demo_service_requests') || '[]'));
  expect(saved).toHaveLength(1);
  expect(saved[0].id).toMatch(/^SR-/);
  await page.goto('/service-tracking.html');
  await page.locator('#requestId').fill(saved[0].id);
  await page.locator('#phone').fill('09120000000');
  await page.locator('#trackForm button[type="submit"]').click();
  await expect(page.locator('#result')).toContainText('درخواست ثبت شد');
});

test('service requests export to CSV', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('aban_demo_service_requests', JSON.stringify([{
    id:'SR-1234567', requestType:'repair', status:'new', priority:'normal',
    createdAt:'2026-12-08T12:00:00.000Z', customerName:'کاربر آزمایشی',
    phone:'09120000000', province:'قم', city:'قم', address:'نشانی آزمایشی',
    brand:'CCK', model:'RO-6', symptoms:['نشتی'], problem:'افت فشار'
  }])));
  await page.goto('/admin-service-requests.html');
  const downloadPromise = page.waitForEvent('download');
  await page.locator('#exportBtn').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('abanmehr-service-requests.csv');
});
