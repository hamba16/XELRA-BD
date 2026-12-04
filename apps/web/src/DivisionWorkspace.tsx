import type { Division, Snapshot } from "./data";
import { EmptyState } from "./design/EmptyState";
const Empty = ({ title, text }: { title: string; text: string }) => <EmptyState title={title} body={text} />;

export function DivisionWorkspace({
  division,
  label,
  data,
  onOpenDocuments,
  onOpenProjects,
}: {
  division: Division;
  label: string;
  data: Snapshot;
  onOpenDocuments: () => void;
  onOpenProjects: () => void;
}) {
  const projects = data.projects.filter((project) => project.division === division);
  const documents = data.documents.filter((document) => document.division === division);
  const approvals = data.requests.filter((request) => request.division === division && request.status === "pending");
  return (
    <div className="division-home">
      <section className="summary matte" aria-label={`${label} summary`}>
        <article className="summary-card">
          <p>Active projects</p>
          <strong>{projects.length}</strong>
          <small>{projects.length ? "Current division register" : "No projects in view"}</small>
        </article>
        <article className="summary-card">
          <p>Documents</p>
          <strong>{documents.length}</strong>
          <small>{documents.length ? "Visible lifecycle records" : "No documents in view"}</small>
        </article>
        <article className="summary-card">
          <p>Pending approvals</p>
          <strong>{approvals.length}</strong>
          <small>{approvals.length ? "Decisions in the shared inbox" : "No pending decisions"}</small>
        </article>
      </section>
      <div className="division-home-grid">
        <section className="matte">
          <p className="eyebrow">{label.toUpperCase()}</p>
          <h2>{division === "ENG" ? "Delivery work" : "Asset work"}</h2>
          {projects.length ? (
            <ul className="division-record-list">
              {projects.slice(0, 6).map((project) => (
                <li key={project.code}>
                  <button type="button" className="request-title" onClick={onOpenProjects}>
                    <strong>{project.code}</strong>
                    <span>{project.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title={`No ${label} projects in view.`} text="Project access and creation are controlled by the existing Projects workspace." />
          )}
          <button className="btn btn-primary" type="button" onClick={onOpenProjects}>Open Projects</button>
        </section>
        <section className="matte">
          <p className="eyebrow">SHARED DOCUMENTS</p>
          <h2>Division records</h2>
          {documents.length ? (
            <ul className="division-record-list">
              {documents.slice(0, 6).map((document) => (
                <li key={document.id}>
                  <button type="button" className="request-title" onClick={onOpenDocuments}>
                    <strong>{document.doc_no}</strong>
                    <span>{document.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title={`No ${label} documents in view.`} text="Open Documents to search or create a draft when your role allows." />
          )}
          <button className="btn" type="button" onClick={onOpenDocuments}>Open Documents</button>
        </section>
      </div>
    </div>
  );
}
