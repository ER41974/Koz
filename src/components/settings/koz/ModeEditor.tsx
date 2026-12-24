import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, X } from "lucide-react";
import type { KozMode, LLMPrompt } from "@/bindings";
import { Dropdown } from "../../ui/Dropdown";
import { Input } from "../../ui/Input";

interface ModeEditorProps {
  mode: KozMode;
  otherModes: KozMode[];
  prompts: LLMPrompt[];
  wakePrefix: string;
  onSave: (mode: KozMode) => void;
  onCancel: () => void;
}

const normalize = (trigger: string) => trigger.trim().toLowerCase();

export const ModeEditor: React.FC<ModeEditorProps> = ({
  mode,
  otherModes,
  prompts,
  wakePrefix,
  onSave,
  onCancel,
}) => {
  const { t } = useTranslation();
  const [name, setName] = useState(mode.name);
  const [trigger, setTrigger] = useState(mode.wake_suffix);
  const [promptId, setPromptId] = useState(mode.prompt_id);

  const isDuplicate = otherModes.some(
    (other) => normalize(other.wake_suffix) === normalize(trigger),
  );
  const canSave = name.trim() !== "" && trigger.trim() !== "" && !isDuplicate;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSave) return;
    onSave({
      ...mode,
      name: name.trim(),
      wake_suffix: trigger.trim(),
      prompt_id: promptId,
    });
  };

  return (
    <form onSubmit={submit} className="px-4 py-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          variant="compact"
          className="flex-1 min-w-32"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("settings.koz.modes.name")}
          aria-label={t("settings.koz.modes.name")}
          autoFocus
        />
        <label className="flex items-center gap-2 text-sm text-mid-gray">
          {wakePrefix}
          <Input
            variant="compact"
            className="w-16 text-center"
            value={trigger}
            onChange={(e) => setTrigger(e.target.value)}
            aria-label={t("settings.koz.modes.trigger")}
            aria-invalid={isDuplicate}
          />
        </label>
      </div>
      <div className="flex items-center gap-2">
        <Dropdown
          className="flex-1"
          selectedValue={promptId ?? ""}
          onSelect={(value) => setPromptId(value || null)}
          options={[
            { value: "", label: t("settings.koz.modes.raw") },
            ...prompts.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
        <button
          type="submit"
          disabled={!canSave}
          className="p-1.5 hover:bg-green-500/20 rounded disabled:opacity-40"
          title={t("common.save")}
          aria-label={t("common.save")}
        >
          <Check size={16} />
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="p-1.5 hover:bg-red-500/20 rounded"
          title={t("common.cancel")}
          aria-label={t("common.cancel")}
        >
          <X size={16} />
        </button>
      </div>
      {isDuplicate && (
        <p className="text-xs text-red-700 dark:text-red-400">
          {t("settings.koz.modes.duplicate")}
        </p>
      )}
    </form>
  );
};
