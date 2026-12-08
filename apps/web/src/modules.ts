import type { Profile } from "./data";
import type { PageFamily } from "./design/PageParts";
export interface WorkspaceModule {
 id: string; label: string; path: string; icon: string; group: string;
 status: "live" | "partial" | "planned"; roles: readonly string[]; family: PageFamily;
 permission?: string; division?: "ENG" | "AMG"; exists: string; missing: string;
}
export const modules: readonly WorkspaceModule[] = [
 { id:"inbox",label:"Home",path:"/inbox",icon:"inbox",group:"Work",status:"partial",roles:[],family:"overview",exists:"Permission-filtered summaries and decisions",missing:"Full cross-module overview acceptance" },
 { id:"requests",label:"Requests",path:"/requests",icon:"requests",group:"Work",status:"live",roles:[],family:"collection",exists:"Submission, scoped decisions, withdrawal and history",missing:"Hosted owner acceptance" },
 { id:"projects",label:"Projects",path:"/projects",icon:"projects",group:"Work",status:"partial",roles:[],family:"collection",permission:"projects.read",exists:"Project register, milestones and progress",missing:"Full engineering delivery lifecycle" },
 { id:"documents",label:"Documents",path:"/documents",icon:"documents",group:"Work",status:"partial",roles:[],family:"collection",exists:"Controlled portal, revisions and private reader",missing:"Hosted R2 acceptance" },
 { id:"capture",label:"Field reports",path:"/capture",icon:"capture",group:"Work",status:"partial",roles:["staff","contractor"],family:"workflow",exists:"Profile-scoped offline capture and sync",missing:"Physical device acceptance" },
 { id:"engineering",label:"Engineering",path:"/engineering",icon:"engineering",group:"Divisions",status:"partial",roles:[],family:"overview",permission:"projects.read",division:"ENG",exists:"Division projects, documents and requests",missing:"Complete work-order lifecycle" },
 { id:"assets",label:"Asset Management",path:"/assets",icon:"assets",group:"Divisions",status:"partial",roles:[],family:"overview",permission:"projects.read",division:"AMG",exists:"Registers, custody and condition records",missing:"Complete maintenance and property modules" },
 { id:"people",label:"People",path:"/people",icon:"people",group:"Company",status:"partial",roles:["staff"],family:"collection",exists:"People, leave, attendance and checklists",missing:"Complete HR acceptance" },
 { id:"finance",label:"Finance",path:"/finance",icon:"finance",group:"Company",status:"partial",roles:["staff"],family:"overview",exists:"Role-scoped finance, claims and payroll workspaces",missing:"Statutory and payment owner acceptance" },
 { id:"help",label:"Helpdesk",path:"/help",icon:"help",group:"Support",status:"partial",roles:[],family:"collection",exists:"Tickets and private threads",missing:"External delivery acceptance" },
 { id:"admin",label:"Administration",path:"/admin",icon:"admin",group:"Support",status:"partial",roles:[],family:"overview",permission:"ops.read",exists:"Operations health and audit tools",missing:"Backup and alert acceptance" },
 { id:"settings",label:"Settings",path:"/settings",icon:"settings",group:"Support",status:"live",roles:[],family:"workflow",exists:"Account and browser appearance preferences",missing:"Hosted profile media acceptance" },
 ...[ ["work-orders","Work Orders"], ["maintenance","Maintenance"], ["procurement","Procurement"], ["inventory","Inventory"], ["real-estate","Real estate"] ].map(([id,label]): WorkspaceModule => ({id,label,path:`/settings?planned=${id}`,icon:"projects",group:"Planned",status:"planned",roles:["it_admin"],family:"overview",exists:"Related register records may be available in existing workspaces",missing:"Dedicated end-to-end module is not built"})),
];
export function visibleModules(profile: Profile | undefined): WorkspaceModule[] {
 if (!profile) return [];
 return modules.filter(m => (!m.roles.length || m.roles.includes(profile.principal)) && (!m.division || profile.divisions.includes(m.division)) && (!m.permission || profile.permissions.includes(m.permission)));
}
