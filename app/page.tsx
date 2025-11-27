export default function HomePage() {
  return (
    <div className="container">
      <header>
        <h1>Prompt Library</h1>
        <p className="subtitle">Save and manage your prompts</p>
      </header>

      <section className="form-section">
        <h2>Add New Prompt</h2>
        <p>Form will be implemented here</p>
      </section>

      <section className="prompts-section">
        <h2>Saved Prompts</h2>
        <div className="prompts-grid">
          <p>Prompts will be displayed here</p>
        </div>
      </section>
    </div>
  );
}

