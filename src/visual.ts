import powerbi from "powerbi-visuals-api";
import * as React from "react";
import { createRoot, Root } from "react-dom/client";
import {
  FormattingModel,
  FormattingSettingsService
} from "powerbi-visuals-utils-formattingmodel";
import { VisualSettings } from "./settings";
import { ChatComponent, DataPoint } from "./component";

import IVisual = powerbi.extensibility.visual.IVisual;
import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisualHost = powerbi.extensibility.IVisualHost;

export class Visual implements IVisual {
  private target: HTMLElement;
  private host: IVisualHost;
  private settings: VisualSettings;
  private formattingSettingsService: FormattingSettingsService;
  private reactRoot: Root;

  constructor(options: VisualConstructorOptions) {
    this.target = options.element;
    this.host = options.host;
    this.settings = new VisualSettings();
    this.formattingSettingsService = new FormattingSettingsService();
    this.reactRoot = createRoot(this.target);
  }

  public update(options: VisualUpdateOptions): void {
    const dataView = options.dataViews?.[0];
    this.settings = VisualSettings.parse<VisualSettings>(dataView);

    const categorical = dataView?.categorical;
    const categories = categorical?.categories?.[0];
    const values = categorical?.values?.[0];

    const categoryValues = categories?.values || [];
    const valueValues = values?.values || [];

    const rows: DataPoint[] = categoryValues.map((c, i) => ({
      category: String(c ?? ""),
      value: Number(valueValues[i] ?? 0)
    }));

    const columns = [
      categories?.source?.displayName || "Category",
      values?.source?.displayName || "Measure"
    ];

    if (rows.length >= 1000) {
      this.host.fetchMoreData(true);
    }

    this.reactRoot.render(
      React.createElement(ChatComponent, {
        rows,
        columns,
        apiKey: this.settings.aiSettings.apiKey,
        endpoint: this.settings.aiSettings.endpoint,
        modelId: this.settings.aiSettings.modelId,
        provider: (this.settings.aiSettings.provider as "openai" | "azure" | "gemini") || "openai"
      })
    );
  }

  public getFormattingModel(): FormattingModel {
    return {
      cards: [
        {
          displayName: "AI Settings",
          uid: "aiSettingsCard",
          groups: [
            {
              displayName: "Connection",
              uid: "aiSettingsConnectionGroup",
              slices: [
                {
                  uid: "aiSettings_apiKey",
                  displayName: "API Key",
                  control: {
                    type: "TextInput",
                    properties: {
                      descriptor: {
                        objectName: "aiSettings",
                        propertyName: "apiKey"
                      },
                      value: this.settings.aiSettings.apiKey
                    }
                  }
                },
                {
                  uid: "aiSettings_endpoint",
                  displayName: "Endpoint",
                  control: {
                    type: "TextInput",
                    properties: {
                      descriptor: {
                        objectName: "aiSettings",
                        propertyName: "endpoint"
                      },
                      value: this.settings.aiSettings.endpoint
                    }
                  }
                },
                {
                  uid: "aiSettings_modelId",
                  displayName: "Model ID",
                  control: {
                    type: "TextInput",
                    properties: {
                      descriptor: {
                        objectName: "aiSettings",
                        propertyName: "modelId"
                      },
                      value: this.settings.aiSettings.modelId
                    }
                  }
                },
                {
                  uid: "aiSettings_provider",
                  displayName: "Provider",
                  control: {
                    type: "Dropdown",
                    properties: {
                      descriptor: {
                        objectName: "aiSettings",
                        propertyName: "provider"
                      },
                      value: {
                        value: this.settings.aiSettings.provider,
                        displayName: this.settings.aiSettings.provider
                      },
                      items: [
                        { value: "openai", displayName: "OpenAI" },
                        { value: "azure", displayName: "Azure OpenAI" },
                        { value: "gemini", displayName: "Gemini" }
                      ]
                    }
                  }
                }
              ]
            }
          ]
        }
      ]
    } as FormattingModel;
  }

  public destroy(): void {
    this.reactRoot?.unmount();
  }
}
