import { expect, test } from '@playwright/test';

const draftId = '11111111-1111-4111-8111-111111111111';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/anon', async (route) => {
    await route.fulfill({
      json: {
        ok: true,
        userId: '22222222-2222-4222-8222-222222222222',
        isAnonymous: true,
        maxDrafts: 2,
      },
    });
  });

  await page.route('**/api/music', async (route) => {
    await route.fulfill({ json: { tracks: [] } });
  });

  await page.route('**/api/invitations/draft', async (route) => {
    await route.fulfill({
      json: {
        ok: true,
        draftId,
        slug: 'e2e-slug',
        updatedAt: new Date().toISOString(),
      },
    });
  });

  await page.route('**/api/invitations/*/preview-token', async (route) => {
    await route.fulfill({
      json: {
        ok: true,
        token: 'e2e-token',
        path: '/preview/e2e-token',
      },
    });
  });

  await page.route('**/preview/e2e-token**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<!doctype html><html><head><title>Preview E2E</title></head><body><h1>Ana &amp; Luis E2E</h1></body></html>',
    });
  });
});

test('quick start aplica evento, diseño y datos base', async ({ page }) => {
  await page.goto('/crear');

  const quickStart = page.getByTestId('quick-start');
  await expect(quickStart).toBeVisible();

  await quickStart.getByRole('button', { name: /15 Años/ }).click();
  await quickStart
    .getByRole('button', { name: /Editorial fotográfica/ })
    .click();
  await quickStart
    .getByLabel('Nombre de la invitación')
    .fill('Ana & Luis E2E');
  await quickStart.getByLabel('Fecha y hora').fill('2027-02-14T20:00');
  await quickStart.getByRole('button', { name: /Empezar a editar/ }).click();

  await expect(page.getByTestId('quick-start')).toHaveCount(0);
  await expect(page.getByTestId('editor-shell')).toBeVisible();
  await expect(page.getByTestId('editor-title')).toHaveText('Ana & Luis E2E');
  await expect(
    page
      .getByTestId('editor-shell')
      .getByText('Editorial fotográfica', { exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Datos principales' })
  ).toBeVisible();
  await expect(page.locator('#invitation-title')).toHaveValue('Ana & Luis E2E');
  await expect(page.locator('#event-date')).toHaveValue('2027-02-14T20:00');
});

test('guarda borrador y abre preview completa en iframe', async ({ page }) => {
  await page.goto('/crear');
  await page.getByRole('button', { name: 'Saltar' }).click();

  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(
    page.getByText('Borrador guardado · e2e-slug').first()
  ).toBeVisible();

  await page.getByRole('button', { name: 'Vista previa', exact: true }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();

  const iframe = dialog.locator('iframe');
  await expect(iframe).toHaveAttribute('src', /\/preview\/e2e-token\?embed=1$/);
  await expect(
    page.frameLocator('iframe').getByRole('heading', {
      name: 'Ana & Luis E2E',
    })
  ).toBeVisible();
});

test('muestra todas las secciones y navega con el índice', async ({ page }) => {
  await page.goto('/crear');
  await page.getByRole('button', { name: 'Saltar' }).click();

  const sections = [
    ['section-1', '¿Qué evento vas a celebrar?'],
    ['section-2', 'Datos principales'],
    ['section-3', 'Ubicación'],
    ['section-4', 'Protagonistas'],
    ['section-5', 'Fotos'],
    ['section-6', 'Música'],
    ['section-7', 'Confirmación y vestimenta'],
    ['section-8', 'Información útil'],
    ['section-9', 'Diseño y estilo'],
  ] as const;

  for (const [id, heading] of sections) {
    await expect(
      page.locator(`#${id}`).getByRole('heading', { name: heading, exact: true })
    ).toBeVisible();
  }

  await page
    .locator('nav')
    .getByRole('button', { name: /Estilo/ })
    .click();

  await expect(page.locator('#section-9')).toBeInViewport();
  await expect(
    page.locator('nav').getByRole('button', { name: /Estilo/ })
  ).toHaveAttribute('aria-current', 'step');
});

test('legacy mantiene el asistente anterior', async ({ page }) => {
  await page.goto('/crear?legacy=1');

  await expect(page.getByTestId('quick-start')).toHaveCount(0);
  await expect(page.getByTestId('editor-shell')).toHaveCount(0);
  await expect(page.getByText('Asistente de creación')).toBeVisible();
  await expect(page.getByText('Paso 1 de 9').first()).toBeVisible();
});

test('quick start es usable en mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/crear');

  await expect(page.getByTestId('quick-start')).toBeVisible();
  await page.getByRole('button', { name: 'Saltar' }).click();

  await expect(page.getByTestId('editor-shell')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Vista previa', exact: true })
  ).toBeVisible();
});
