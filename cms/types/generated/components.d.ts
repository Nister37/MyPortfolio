import type { Schema, Struct } from "@strapi/strapi";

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
      "project.repository-link": ProjectRepositoryLink;
    }
  }
}
