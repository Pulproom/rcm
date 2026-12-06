/** Read-only inputs shared by server projections and dashboard presentation. */
export interface DashboardModel {
  storyNow?: import("./calendar.js").StoryNow;
  memories: any[]; relationships: any[]; relationshipEvents: any[]; physicalIntimacy: any[];
  entities: any[]; assertions: any[]; beliefs: any[]; promises: any[]; calendarEvents?: any[];
  personaEntity: string | null; viewPreferences: { personaEntity: string | null; hiddenAnniversaries: string[] };
  endedAssertions: any[]; endedBeliefs:any[]; promiseHistory:any[]; pendingReviews?:number; extractionAudits?:any[]; reconciliationReviews?:any[]; conflicts?:any[]; seeds?:any[];
  [key: string]: any;
}
