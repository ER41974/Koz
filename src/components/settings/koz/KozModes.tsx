import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { commands } from "@/bindings";
import type { KozMode, Result } from "@/bindings";
import { useSettings } from "../../../hooks/useSettings";
import { Alert } from "../../ui/Alert";
import { SettingsGroup } from "../../ui/SettingsGroup";
import { ModeEditor } from "./ModeEditor";

/** `editing` holds the id of the open mode, or NEW while adding one. */
const NEW = "new";

export const KozModes: React.FC = () => {
  const { t } = useTranslation();
  const { getSetting, updateSetting, refreshSettings } = useSettings();
  const [editing, setEditing] = useState<string | null>(null);

  const modes = getSetting("koz_modes") ?? [];
  const prompts = getSetting("post_process_prompts") ?? [];
  const wakePrefix = getSetting("wake_word_prefix") ?? "";
  const providerId = getSetting("post_process_provider_id") ?? "";
  const aiModel = getSetting("post_process_models")?.[providerId];
  const needsAiModel = !aiModel && modes.some((m) => m.enabled && m.prompt_id);

  const run = async (command: Promise<Result<null, string>>) => {
    const result = await command;
    if (result.status === "error") toast.error(result.error);
    setEditing(null);
    await refreshSettings();
  };

  const nextTrigger = () => {
    const used = modes
      .map((m) => Number(m.wake_suffix))
      .filter(Number.isFinite);
    return String(Math.max(0, ...used) + 1);
  };

  return (
    <SettingsGroup title={t("settings.koz.modes.title")}>
      {needsAiModel && (
        <Alert variant="warning" contained>
          {t("settings.koz.modes.needsAiModel")}{" "}
          {!getSetting("post_process_enabled") && (
            <button
              className="underline"
              onClick={() => updateSetting("post_process_enabled", true)}
            >
              {t("settings.koz.modes.showPostProcessing")}
            </button>
          )}
        </Alert>
      )}

      {modes.map((mode) =>
        editing === mode.id ? (
          <ModeEditor
            key={mode.id}
            mode={mode}
            otherModes={modes.filter((m) => m.id !== mode.id)}
            prompts={prompts}
            wakePrefix={wakePrefix}
            onSave={(updated) => run(commands.updateKozMode(updated))}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <div key={mode.id} className="flex items-center gap-2 px-4 py-3">
            <label className="flex items-center gap-2 flex-1 min-w-0">
              <input
                type="checkbox"
                checked={mode.enabled}
                onChange={() =>
                  run(
                    commands.updateKozMode({ ...mode, enabled: !mode.enabled }),
                  )
                }
                className="accent-logo-primary"
              />
              <span className="text-sm font-medium truncate">{mode.name}</span>
              <span className="text-xs text-mid-gray whitespace-nowrap">
                {wakePrefix} {mode.wake_suffix}
              </span>
              <span className="text-xs text-mid-gray/60 truncate">
                {prompts.find((p) => p.id === mode.prompt_id)?.name ??
                  t("settings.koz.modes.raw")}
              </span>
            </label>
            <button
              onClick={() => setEditing(mode.id)}
              className="p-1.5 hover:bg-mid-gray/20 rounded"
              title={t("common.edit")}
              aria-label={`${t("common.edit")} ${mode.name}`}
            >
              <Pencil size={14} />
            </button>
            <button
              onClick={() => run(commands.deleteKozMode(mode.id))}
              className="p-1.5 hover:bg-red-500/20 rounded"
              title={t("common.delete")}
              aria-label={`${t("common.delete")} ${mode.name}`}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ),
      )}

      {editing === NEW ? (
        <ModeEditor
          mode={{
            id: `mode_custom_${Date.now()}`,
            name: "",
            wake_suffix: nextTrigger(),
            prompt_id: null,
            enabled: true,
          }}
          otherModes={modes}
          prompts={prompts}
          wakePrefix={wakePrefix}
          onSave={(mode) =>
            run(
              commands.addKozMode(
                mode.id,
                mode.name,
                mode.wake_suffix,
                mode.prompt_id,
              ),
            )
          }
          onCancel={() => setEditing(null)}
        />
      ) : (
        <button
          onClick={() => setEditing(NEW)}
          className="flex items-center gap-2 px-4 py-3 text-sm text-mid-gray hover:text-text transition-colors w-full"
        >
          <Plus size={14} /> {t("settings.koz.modes.add")}
        </button>
      )}
    </SettingsGroup>
  );
};
