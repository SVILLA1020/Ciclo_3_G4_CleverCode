import { dataViewObjectsParser } from "powerbi-visuals-utils-dataviewutils";

export class AiSettings {
  public apiKey: string = "";
  public endpoint: string = "";
  public modelId: string = "";
  public provider: string = "openai";
}

export class VisualSettings extends dataViewObjectsParser.DataViewObjectsParser {
  public aiSettings: AiSettings = new AiSettings();
}
