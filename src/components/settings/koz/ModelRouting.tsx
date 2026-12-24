import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useSettings } from "../../../hooks/useSettings";
import { useModelStore } from "../../../stores/modelStore";
import { Dropdown } from "../../ui/Dropdown";
import { SettingContainer } from "../../ui/SettingContainer";
import { SettingsGroup } from "../../ui/SettingsGroup";
import { ToggleSwitch } from "../../ui/ToggleSwitch";
import { CommitInput } from "./CommitInput";

const MIN_SECONDS = 5;
const MAX_SECONDS = 120;

export const ModelRouting: React.FC = () => {
  const { t } = useTranslation();
  const { getSetting, updateSetting, isUpdating } = useSettings();
  const { models, loadModels } = useModelStore();

  useEffect(() => {
    loadModels();
  }, [loadModels]);

  const enabled = getSetting("auto_switch_model") ?? false;
  const seconds = getSetting("auto_switch_threshold_secs") ?? 20;
  const options = [
    { value: "", label: t("settings.koz.routing.selectedModel") },
    ...models
      .filter((model) => model.is_downloaded)
      .map((model) => ({ value: model.id, label: model.name })),
  ];

  const saveThreshold = (value: string) => {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed)) return;
    updateSetting(
      "auto_switch_threshold_secs",
      Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, parsed)),
    );
  };

  const modelPicker = (key: "light_model_id" | "heavy_model_id") => (
    <Dropdown
      options={options}
      selectedValue={getSetting(key) ?? ""}
      onSelect={(id) => updateSetting(key, id || null)}
    />
  );

  return (
    <SettingsGroup title={t("settings.koz.routing.title")}>
      <ToggleSwitch
        checked={enabled}
        onChange={(value) => updateSetting("auto_switch_model", value)}
        isUpdating={isUpdating("auto_switch_model")}
        label={t("settings.koz.routing.label")}
        description={t("settings.koz.routing.description")}
        descriptionMode="tooltip"
        grouped={true}
      />
      {enabled && (
        <>
          <SettingContainer
            title={t("settings.koz.routing.threshold")}
            description={t("settings.koz.routing.thresholdDescription")}
            grouped={true}
          >
            <CommitInput
              className="w-20 text-center"
              inputMode="numeric"
              value={String(seconds)}
              onCommit={saveThreshold}
              aria-label={t("settings.koz.routing.threshold")}
            />
          </SettingContainer>
          <SettingContainer
            title={t("settings.koz.routing.short")}
            description={t("settings.koz.routing.shortDescription")}
            grouped={true}
          >
            {modelPicker("light_model_id")}
          </SettingContainer>
          <SettingContainer
            title={t("settings.koz.routing.long")}
            description={t("settings.koz.routing.longDescription")}
            grouped={true}
          >
            {modelPicker("heavy_model_id")}
          </SettingContainer>
        </>
      )}
    </SettingsGroup>
  );
};
