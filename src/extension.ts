import * as vscode from 'vscode';
import * as path from 'path';
import { LanguageClient, LanguageClientOptions, ServerOptions } from 'vscode-languageclient/node';
import { error } from 'console';

let client: LanguageClient;

class Logger {
	constructor(private channel: vscode.LogOutputChannel) {}

	info(message: string): void {
		this.channel.info(message);
	}

	error(errorOrMessage: Error | string): void {
		this.channel.error(errorOrMessage);
	}

	warn(message: string): void {
		this.channel.warn(message);
	}

	debug(message: string): void {
		this.channel.debug(message);
	}

	trace(message: string): void {
		this.channel.trace(message);
	}

	show(): void {
		this.channel.show();
	}
}

let logger: Logger;

export async function activate(context: vscode.ExtensionContext) {
	// Create output channel and logger
	const outputChannel = vscode.window.createOutputChannel('PowerShell Specter Script Analysis', { log: true });
	const traceOutputChannel = vscode.window.createOutputChannel('PowerShell Specter LSP', { log: true });

	logger = new Logger(outputChannel);

	logger.info('Activating PowerShell Specter Script Analysis extension...');

	// Get the path to the language server executable
	const serverExecutable = path.join(context.extensionPath, 'dist', 'lspserver', 'Specter.Server.exe');
	logger.debug(`Language server path: ${serverExecutable}`);

	const configPath = vscode.workspace.getConfiguration('specter').get<string>('configPath');
	const workspacePath = vscode.workspace.workspaceFolders?.[0].uri.fsPath ?? context.extensionPath;
	const serverArgs = ['lsp'];
	if (configPath) {
		serverArgs.push('--config', path.isAbsolute(configPath) ? configPath : path.resolve(workspacePath, configPath));
	}

	const serverOptions: ServerOptions = {
		run: {
			command: serverExecutable,
			args: serverArgs,
			options: {
				shell: false
			}
		},
		debug: {
			command: serverExecutable,
			args: serverArgs,
			options: {
				shell: false,
				detached: false
			}
		}
	};

	const clientOptions: LanguageClientOptions = {
		documentSelector: [
			{ scheme: 'file', language: 'powershell' }
		],
		synchronize: {
			fileEvents: vscode.workspace.createFileSystemWatcher('**/*.ps1')
		},
		outputChannel,
		traceOutputChannel
	};

	client = new LanguageClient(
		'powerShellSpecter',
		'PowerShell Specter Script Analysis',
		serverOptions,
		clientOptions
	);

	try {
		logger.info('Starting PowerShell Specter Script Analysis language client...');
		logger.debug(`Server options: ${JSON.stringify(serverOptions)}`);
		await client.start();
		logger.info('PowerShell Specter Script Analysis started successfully');
		logger.show();
	} catch (error) {
		if (error instanceof Error) { logger.error(error) }
		else { logger.error(`Unknown error: ${error}`) }
		logger.show();
		vscode.window.showErrorMessage(`Failed to start PowerShell Specter Script Analysis: ${error}`);
	}
}

export function deactivate(): Thenable<void> | undefined {
	if (!client) {
		return undefined;
	}
	logger?.info('Deactivating PowerShell Specter Script Analysis extension...');
	return client.stop();
}
