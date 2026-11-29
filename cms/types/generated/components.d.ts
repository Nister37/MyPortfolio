import type { Schema, Struct } from "@strapi/strapi";

export interface ProjectDemoVideo extends Struct.ComponentSchema {
  collectionName: "components_project_demo_videos";
  info: {
    displayName: "Demo video";
  };
  attributes: {
    description: Schema.Attribute.Text;
    durationSeconds: Schema.Attribute.Integer & Schema.Attribute.SetMinMax<{ min: 1 }>;
    language: Schema.Attribute.Enumeration<["en", "pl"]> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<"en">;
    posterUrl: Schema.Attribute.String;
    subtitlesUrl: Schema.Attribute.String;
    title: Schema.Attribute.String & Schema.Attribute.Required;
    videoUrl: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface ProjectRepositoryLink extends Struct.ComponentSchema {
  collectionName: "components_project_repository_links";
  info: {
    displayName: "Repository link";
  };
  attributes: {
    description: Schema.Attribute.String;
    name: Schema.Attribute.String & Schema.Attribute.Required;
    url: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

declare module "@strapi/strapi" {
  export namespace Public {
    export interface ComponentSchemas {
      "project.demo-video": ProjectDemoVideo;
      "project.repository-link": ProjectRepositoryLink;
    }
  }
}
