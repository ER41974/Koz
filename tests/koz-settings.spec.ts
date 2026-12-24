import { test, expect, type Page } from "@playwright/test";

type Call = { command: string; args: Record<string, unknown> };

/** Opens the Koz settings on an in-memory stand-in for the Rust backend. */
async function openKozSettings(page: Page) {
  await page.addInitScript(() => {
    const settings = {
      bindings: {},
      app_language: "fr",
      koz_modes: [
        ["1", "Dictée brute", null],
        ["2", "Correction", "correction"],
      ].map(([suffix, name, prompt]) => ({
        id: `mode_${suffix}`,
        name,
        wake_suffix: suffix,
        prompt_id: prompt,
        enabled: true,
      })),
      wake_word_prefix: "Jarvis",
      wake_word_enabled: true,
      post_process_enabled: false,
      post_process_provider_id: "openai",
      post_process_models: { openai: "" },
      post_process_prompts: [
        { id: "correction", name: "Correction", prompt: "" },
      ],
    };
    const calls: unknown[] = [];
    const invoke = async (command: string, args: Record<string, unknown>) => {
      calls.push({ command, args });
      switch (command) {
        case "get_app_settings":
        case "get_default_settings":
          return structuredClone(settings);
        case "has_any_models_available":
          return true;
        case "set_wake_word_prefix":
          settings.wake_word_prefix = args.prefix as string;
          return null;
        default:
          return command.startsWith("get_available") ? [] : null;
      }
    };
    Object.assign(window, {
      kozCalls: calls,
      __TAURI_OS_PLUGIN_INTERNALS__: { platform: "windows" },
      __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener() {} },
      __TAURI_INTERNALS__: { invoke, transformCallback: () => 1 },
    });
  });
  await page.goto("/");
  await page.getByTitle("Koz", { exact: true }).click();
}

const callsTo = (page: Page, command: string) =>
  page.evaluate(
    (name) =>
      (window as unknown as { kozCalls: Call[] }).kozCalls
        .filter((call) => call.command === name)
        .map((call) => call.args),
    command,
  );

test.describe("Koz settings", () => {
  test.beforeEach(({ page }) => openKozSettings(page));

  test("shows real accents and warns when no AI model is set", async ({
    page,
  }) => {
    await expect(
      page.getByText("Choisir le modèle selon la durée"),
    ).toBeVisible();
    await expect(page.locator("body")).not.toContainText("\\u00");
    await expect(page.getByText("ont besoin d'un modèle d'IA")).toBeVisible();
  });

  test("can turn a mode back to raw text", async ({ page }) => {
    await page.getByRole("button", { name: "Modifier Correction" }).click();
    const form = page.locator("form");
    await form.getByRole("button", { name: "Correction" }).click();
    await form.getByRole("button", { name: "Texte brut" }).click();
    await form.getByRole("button", { name: "Enregistrer" }).click();

    await expect
      .poll(() => callsTo(page, "update_koz_mode"))
      .toEqual([
        {
          mode: {
            id: "mode_2",
            name: "Correction",
            wake_suffix: "2",
            prompt_id: null,
            enabled: true,
          },
        },
      ]);
  });

  test("refuses a trigger that another mode uses", async ({ page }) => {
    await page.getByRole("button", { name: "Modifier Correction" }).click();
    await page.getByLabel("Déclencheur").fill("1");
    await expect(
      page.getByText("Un autre mode utilise déjà ce déclencheur."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Enregistrer" }),
    ).toBeDisabled();
  });

  test("saves the wake word once, and never an empty one", async ({ page }) => {
    const word = page.getByRole("textbox", { name: "Mot-clé" });
    await word.fill("Koz");
    await word.press("Enter");
    await expect(word).toHaveValue("Koz");
    await word.fill(" ");
    await word.blur();
    await expect(word).toHaveValue("Koz");
    expect(await callsTo(page, "set_wake_word_prefix")).toEqual([
      { prefix: "Koz" },
    ]);
  });
});
