import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSettings } from "../../../hooks/useSettings";
import { SettingContainer } from "../../ui/SettingContainer";
import { SettingsGroup } from "../../ui/SettingsGroup";
import { Textarea } from "../../ui/Textarea";
import { ToggleSwitch } from "../../ui/ToggleSwitch";
import { CommitInput } from "./CommitInput";
import { KozModes } from "./KozModes";
import { ModelRouting } from "./ModelRouting";

export const KozSettings: React.FC = () => {
  const { t } = useTranslation();
  const { getSetting, updateSetting, isUpdating } = useSettings();

  const wakePrefix = getSetting("wake_word_prefix") ?? "";
  const wakeEnabled = getSetting("wake_word_enabled") ?? true;
  const savedHint = getSetting("whisper_initial_prompt") ?? "";
  const [hint, setHint] = useState(savedHint);
  useEffect(() => setHint(savedHint), [savedHint]);

  return (
    <div className="max-w-3xl w-full mx-auto space-y-6">
      <SettingsGroup title={t("settings.koz.wakeWord.title")}>
        <ToggleSwitch
          checked={wakeEnabled}
          onChange={(value) => updateSetting("wake_word_enabled", value)}
          isUpdating={isUpdating("wake_word_enabled")}
          label={t("settings.koz.wakeWord.label")}
          description={t("settings.koz.wakeWord.description", {
            example: `${wakePrefix} 3`,
          })}
          descriptionMode="inline"
          grouped={true}
        />
        {wakeEnabled && (
          <SettingContainer
            title={t("settings.koz.wakeWord.word")}
            description={t("settings.koz.wakeWord.wordDescription")}
            grouped={true}
          >
            <CommitInput
              className="w-40"
              value={wakePrefix}
              onCommit={(value) => {
                if (value) updateSetting("wake_word_prefix", value);
              }}
              aria-label={t("settings.koz.wakeWord.word")}
            />
          </SettingContainer>
        )}
      </SettingsGroup>

      {wakeEnabled && <KozModes />}

      <ModelRouting />

      <SettingsGroup title={t("settings.koz.whisper.title")}>
        <SettingContainer
          title={t("settings.koz.whisper.label")}
          description={t("settings.koz.whisper.description")}
          descriptionMode="inline"
          layout="stacked"
          grouped={true}
        >
          <Textarea
            variant="compact"
            className="w-full"
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            onBlur={() => {
              if (hint !== savedHint)
                updateSetting("whisper_initial_prompt", hint.trim());
            }}
            aria-label={t("settings.koz.whisper.label")}
          />
        </SettingContainer>
      </SettingsGroup>
    </div>
  );
};
