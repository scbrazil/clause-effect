export function Sidebar() {
  return (
    <aside className="sidebar">
      <a className="brand" href="#" aria-label="ClauseEffect home">
        <span className="brand-mark">ce<span>.</span></span>
        <span className="brand-name">clauseeffect</span>
      </a>
      <div className="workspace-label">WORKSPACE</div>
      <button className="workspace-switch">
        <span className="workspace-icon">N</span>
        <span><strong>Northstar Legal</strong><small>Deal team</small></span>
        <span className="chevron">⌄</span>
      </button>
      <div className="nav-group">
        <div className="nav-caption">WORKSPACE</div>
        <button className="nav-item"><span className="nav-icon">◫</span>Overview</button>
        <button className="nav-item active"><span className="nav-icon">▤</span>Deals<span className="nav-count">4</span></button>
        <button className="nav-item"><span className="nav-icon">▧</span>Playbooks<span className="nav-dot" /></button>
        <button className="nav-item"><span className="nav-icon">⌕</span>Search</button>
      </div>
      <div className="nav-group deal-nav">
        <div className="nav-caption">RECENT DEALS <button className="tiny-plus" aria-label="Add deal">+</button></div>
        <button className="deal-link selected"><span className="deal-pip pip-blue" /><span>Project Northstar</span><span className="deal-open">↗</span></button>
        <button className="deal-link"><span className="deal-pip pip-amber" /><span>Meridian Systems</span></button>
        <button className="deal-link"><span className="deal-pip pip-green" /><span>Atlas Health</span></button>
        <button className="deal-link"><span className="deal-pip pip-gray" /><span>Fieldstone recap</span></button>
      </div>
      <div className="sidebar-bottom">
        <button className="nav-item"><span className="nav-icon">⚙</span>Settings</button>
        <div className="profile"><div className="avatar">SB</div><div><strong>Sean Brazil</strong><small>Attorney · Admin</small></div><span className="more">···</span></div>
      </div>
    </aside>
  );
}
