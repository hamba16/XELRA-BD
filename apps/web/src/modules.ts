import type { Profile } from "./data";
import type { PageFamily } from "./design/PageParts";
export interface WorkspaceModule {
 id: string; label: string; path: string; icon: string; group: string;
 status: "live" | "partial" | "planned"; roles: readonly string[]; family: PageFamily;
 permission?: string; division?: "ENG" | "AMG"; exists: string; missing: string;
}
export const modules: readonly WorkspaceModule[] = [
 { id:"inbox",label:"Home",path:"/inbox",icon:"inbox",group:"Work",status:"partial",roles:[],family:"overview",exists:"Permission-filtered summaries, action centre, authorised search and linked activity",missing:"Hosted cross-module owner acceptance" },
 { id:"requests",label:"Requests",path:"/requests",icon:"requests",group:"Work",status:"live",roles:[],family:"collection",exists:"Submission, scoped decisions, withdrawal and history",missing:"Hosted owner acceptance" },
 { id:"projects",label:"Projects",path:"/projects",icon:"projects",group:"Work",status:"partial",roles:[],family:"collection",permission:"projects.read",exists:"Client dashboards, division-scoped client portfolio, ownership, published updates, milestones and delivery work",missing:"Hosted client and director acceptance; contract certification" },
 { id:"documents",label:"Documents",path:"/documents",icon:"documents",group:"Work",status:"partial",roles:[],family:"collection",exists:"Controlled hub, contextual private previews, explicit external sharing, revision comments and approval evidence",missing:"Hosted R2 acceptance; private Office/CAD conversion and resumable large files" },
 { id:"capture",label:"Field reports",path:"/capture",icon:"capture",group:"Work",status:"partial",roles:["staff","contractor"],family:"workflow",exists:"Profile-scoped offline capture and sync",missing:"Physical device acceptance" },
 { id:"engineering",label:"Engineering",path:"/engineering",icon:"engineering",group:"Divisions",status:"partial",roles:[],family:"overview",permission:"projects.read",division:"ENG",exists:"Division projects, documents and requests",missing:"Complete work-order lifecycle" },
 { id:"assets",label:"Asset Management",path:"/assets",icon:"assets",group:"Divisions",status:"partial",roles:[],family:"overview",permission:"projects.read",division:"AMG",exists:"Registers, custody and condition records",missing:"Complete maintenance and property modules" },
 { id:"people",label:"People",path:"/people",icon:"people",group:"Company",status:"partial",roles:["staff"],family:"collection",exists:"People, leave, attendance and checklists",missing:"Complete HR acceptance" },
 { id:"finance",label:"Finance",path:"/finance",icon:"finance",group:"Company",status:"partial",roles:["staff"],family:"overview",exists:"Role-scoped finance, claims, verified invoice publication, recorded client receipts and payroll workspaces",missing:"Statutory, reconciliation and payment owner acceptance" },
 { id:"work-orders",label:"Work Orders",path:"/work-orders",icon:"projects",group:"Operations",status:"partial",roles:["staff","contractor"],family:"workflow",exists:"Assigned delivery work, due dates, document evidence, review, completion and reusable checklists",missing:"Dedicated costing, dispatch and contract certification" },
 { id:"maintenance",label:"Maintenance",path:"/maintenance",icon:"assets",group:"Operations",status:"partial",roles:["staff","contractor"],family:"workflow",exists:"Asset-linked maintenance history, reviewed completion, recurring follow-up and inspection checklists",missing:"Spare parts, maintenance cost ledger and hosted acceptance" },
 { id:"procurement",label:"Procurement",path:"/procurement",icon:"finance",group:"Operations",status:"partial",roles:["staff"],family:"collection",exists:"Requisition approval workflow, purchasing drafts and authorised supplier register",missing:"Purchase-order release, goods receipt and payment routing" },
 { id:"inventory",label:"Inventory",path:"/inventory",icon:"assets",group:"Operations",status:"partial",roles:[],family:"collection",permission:"registers.manage",exists:"Equipment details, condition, location, custody and history",missing:"Stock movements and inventory valuation" },
 { id:"real-estate",label:"Real estate",path:"/real-estate",icon:"assets",group:"Operations",status:"partial",roles:[],family:"overview",permission:"registers.manage",exists:"Property and land portfolio, condition, surveys and recorded values",missing:"Leases, rent collection and statutory valuation acceptance" },
 { id:"help",label:"Helpdesk",path:"/help",icon:"help",group:"Support",status:"partial",roles:[],family:"collection",exists:"Tickets and private threads",missing:"External delivery acceptance" },
 { id:"admin",label:"Administration",path:"/admin",icon:"admin",group:"Support",status:"partial",roles:[],family:"overview",permission:"ops.read",exists:"Operations health and audit tools",missing:"Backup and alert acceptance" },
 { id:"settings",label:"Settings",path:"/settings",icon:"settings",group:"Support",status:"live",roles:[],family:"workflow",exists:"Account, appearance, personal time zone and permission-controlled Countries and Primitives",missing:"Hosted country migration/profile media acceptance; reporting preference, ladder editor and walkthrough archive" },
 { id:"profiles",label:"Sample roles",path:"/profiles",icon:"people",group:"Support",status:"live",roles:["it_admin"],family:"collection",exists:"Every seeded role and composed job persona with isolated sample tasks, documents and permission reference",missing:"Real account provisioning and role-owner acceptance remain separate" },
];
export function visibleModules(profile: Profile | undefined): WorkspaceModule[] {
 if (!profile) return [];
 return modules.filter(m => (!m.roles.length || m.roles.includes(profile.principal)) && (!m.division || profile.divisions.includes(m.division)) && (!m.permission || profile.permissions.includes(m.permission)));
}
