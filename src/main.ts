import { EditorView } from '@codemirror/view';
import { Editor, MarkdownView, Plugin, setIcon } from 'obsidian';
import { AiAccess } from './editor/ai-access';
import { box } from './editor/box';
import { goNewer, goOlder } from './editor/go-to-session';
import { rewriter } from './editor/rewriter';
import { mapVimKeys } from './editor/vim-keys';
import { writingState } from './editor/writing-state';
import { DEFAULT_SETTINGS, getConnection, Settings } from './settings/settings';
import { SettingsPage } from './settings/settings-page';
import { getStatus, OpenNote } from './settings/status';
import { openStatusMenu } from './settings/status-menu';

export default class WriterAssistantPlugin extends Plugin {
	settings: Settings = DEFAULT_SETTINGS;
	private showProblem: (problem: string | null) => void = () => {};
	private unmapVimKeys: () => void = () => {};

	async onload() {
		this.settings = {
			...DEFAULT_SETTINGS,
			...((await this.loadData()) as Partial<Settings> | null),
		};

		const statusBar = this.addStatusBarItem();
		statusBar.addClasses(['mod-clickable', 'writer-assistant-status']);
		setIcon(statusBar.createSpan({ cls: 'status-bar-item-icon' }), 'wand-sparkles');
		const statusText = statusBar.createSpan();
		let lastProblem: string | null = null;
		const showStatus = () => {
			const { state, text } = getStatus(this.settings, lastProblem, this.getOpenNote());
			statusBar.dataset.state = state;
			statusText.setText(text);
		};
		this.showProblem = (problem) => {
			lastProblem = problem;
			showStatus();
		};
		this.registerEvent(this.app.workspace.on('active-leaf-change', showStatus));
		this.registerEvent(this.app.workspace.on('file-open', showStatus));
		this.registerDomEvent(statusBar, 'click', (event) =>
			openStatusMenu(event, {
				app: this.app,
				settings: this.settings,
				save: () => this.saveSettings(),
				showProblem: this.showProblem,
			}),
		);

		const ai: AiAccess = {
			isOn: () => this.settings.isOn,
			getConnection: () => getConnection(this.app, this.settings),
			showProblem: this.showProblem,
		};
		this.registerEditorExtension([
			writingState,
			rewriter(ai),
			box(ai),
			EditorView.updateListener.of(({ docChanged, selectionSet }) => {
				if (docChanged || selectionSet) showStatus();
			}),
		]);
		this.addGoToCommand('older', goOlder);
		this.addGoToCommand('newer', (view) => goNewer(view, 1));
		this.addSettingTab(new SettingsPage(this.app, this));
		this.applySettings();
		this.register(() => this.unmapVimKeys());
	}

	async saveSettings() {
		await this.saveData(this.settings);
		this.applySettings();
	}

	private getOpenNote(): OpenNote | null {
		const editor = this.app.workspace.getActiveViewOfType(MarkdownView)?.editor;
		return editor
			? { text: editor.getValue(), cursor: editor.posToOffset(editor.getCursor()) }
			: null;
	}

	private applySettings() {
		this.showProblem(null);
		this.unmapVimKeys();
		this.unmapVimKeys = mapVimKeys(this.settings.vimKeys);
	}

	private addGoToCommand(
		direction: 'older' | 'newer',
		go: (view: EditorView) => void,
	) {
		this.addCommand({
			id: `go-to-${direction}-change`,
			name: `Go to the ${direction} change`,
			editorCallback: (editor) =>
				go((editor as Editor & { cm: EditorView }).cm),
		});
	}
}
