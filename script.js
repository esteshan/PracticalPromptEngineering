// Prompt Library Application

class PromptLibrary {
    constructor() {
        this.storageKey = 'promptLibrary';
        this.prompts = this.loadPrompts();
        this.init();
    }

    init() {
        const form = document.getElementById('promptForm');
        form.addEventListener('submit', (e) => this.handleSubmit(e));
        
        this.renderPrompts();
    }

    loadPrompts() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('Error loading prompts:', error);
            return [];
        }
    }

    savePrompts() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.prompts));
        } catch (error) {
            console.error('Error saving prompts:', error);
        }
    }

    handleSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const titleInput = document.getElementById('promptTitle');
        const contentInput = document.getElementById('promptContent');
        
        const title = titleInput.value.trim();
        const content = contentInput.value.trim();
        
        if (!title || !content) {
            return;
        }

        const prompt = {
            id: Date.now().toString(),
            title,
            content,
            createdAt: new Date().toISOString()
        };

        this.prompts.unshift(prompt);
        this.savePrompts();
        this.renderPrompts();
        
        form.reset();
    }

    deletePrompt(id) {
        this.prompts = this.prompts.filter(prompt => prompt.id !== id);
        this.savePrompts();
        this.renderPrompts();
    }

    getPreview(content, maxWords = 15) {
        const words = content.split(/\s+/);
        if (words.length <= maxWords) {
            return content;
        }
        return words.slice(0, maxWords).join(' ') + '...';
    }

    renderPrompts() {
        const container = document.getElementById('promptsContainer');
        const emptyState = document.getElementById('emptyState');
        
        container.innerHTML = '';
        
        if (this.prompts.length === 0) {
            container.style.display = 'none';
            emptyState.classList.add('visible');
        } else {
            container.style.display = 'grid';
            emptyState.classList.remove('visible');
            
            this.prompts.forEach(prompt => {
                const card = this.createPromptCard(prompt);
                container.appendChild(card);
            });
        }
    }

    createPromptCard(prompt) {
        const card = document.createElement('div');
        card.className = 'prompt-card';
        
        const preview = this.getPreview(prompt.content);
        
        card.innerHTML = `
            <div class="prompt-card-header">
                <h3 class="prompt-card-title">${this.escapeHtml(prompt.title)}</h3>
            </div>
            <p class="prompt-card-preview">${this.escapeHtml(preview)}</p>
            <div class="prompt-card-footer">
                <button class="btn btn-danger" data-id="${prompt.id}">Delete</button>
            </div>
        `;
        
        const deleteBtn = card.querySelector('.btn-danger');
        deleteBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to delete this prompt?')) {
                this.deletePrompt(prompt.id);
            }
        });
        
        return card;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new PromptLibrary();
});

