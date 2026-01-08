import type {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	INodePropertyOptions,
	INodeProperties,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';
import { exec } from 'child_process';
import { promisify } from 'util';
import { COMMAND_TEMPLATES, renderTemplate } from './templates';

const execAsync = promisify(exec);

export class CommandExecutor implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Command Executor',
		name: 'commandExecutor',
		icon: { light: 'file:commandExecutor.svg', dark: 'file:commandExecutor.dark.svg' },
		group: ['transform'],
		version: 1,
		description: 'Execute shell commands on self-hosted n8n instances',
		defaults: {
			name: 'Command Executor',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		usableAsTool: true,
		properties: [
			{
				displayName: 'Mode',
				name: 'mode',
				type: 'options',
				options: [
					{
						name: 'Generic Command',
						value: 'generic',
						description: 'Execute any shell command',
					},
					{
						name: 'Template',
						value: 'template',
						description: 'Use a pre-configured command template',
					},
				],
				default: 'generic',
				description: 'Choose how to specify the command',
			},
			{
				displayName: 'Security Warning',
				name: 'securityNotice',
				type: 'notice',
				default: '',
				displayOptions: {
					show: {
						mode: ['generic'],
					},
				},
			},
			{
				displayName: 'Command',
				name: 'command',
				type: 'string',
				typeOptions: {
					rows: 4,
				},
				default: '',
				required: true,
				displayOptions: {
					show: {
						mode: ['generic'],
					},
				},
				placeholder: 'echo "Hello, World!"',
				description: 'The shell command to execute. Use with caution!.',
			},
			{
				displayName: 'Template',
				name: 'template',
				type: 'options',
				options: COMMAND_TEMPLATES.map((t) => ({
					name: t.name,
					value: t.value,
					description: t.description,
				})) as INodePropertyOptions[],
				default: '',
				required: true,
				displayOptions: {
					show: {
						mode: ['template'],
					},
				},
				description: 'Select a command template',
			},
			// Dynamic fields for templates - we'll generate these based on selected template
			...COMMAND_TEMPLATES.flatMap((template) =>
				template.fields.map((field) => ({
					displayName: field.displayName,
					name: `template_${template.value}_${field.name}`,
					type: field.type,
					default: field.default ?? '',
					required: field.required ?? false,
					description: field.description ?? '',
					placeholder: field.placeholder ?? '',
					...(field.options ? { options: field.options as INodePropertyOptions[] } : {}),
				...(field.typeOptions ? { typeOptions: field.typeOptions as INodeProperties['typeOptions'] } : {}),
					displayOptions: {
						show: {
							mode: ['template'],
							template: [template.value],
						},
					},
				})),
			),
			{
				displayName: 'Working Directory',
				name: 'workingDirectory',
				type: 'string',
				default: '',
				description: 'Working directory for command execution (optional)',
				placeholder: '/path/to/directory',
			},
			{
				displayName: 'Timeout (Seconds)',
				name: 'timeout',
				type: 'number',
				default: 30,
				description: 'Maximum time to wait for command completion',
				typeOptions: {
					minValue: 1,
					maxValue: 300,
				},
			},
			{
				displayName: 'Environment Variables',
				name: 'envVars',
				type: 'fixedCollection',
				typeOptions: {
					multipleValues: true,
				},
				default: {},
				options: [
					{
						name: 'values',
						displayName: 'Variable',
						values: [
							{
								displayName: 'Name',
								name: 'name',
								type: 'string',
								default: '',
								description: 'Environment variable name',
							},
							{
								displayName: 'Value',
								name: 'value',
								type: 'string',
								default: '',
								description: 'Environment variable value',
							},
						],
					},
				],
				description: 'Custom environment variables for the command',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
			try {
				const mode = this.getNodeParameter('mode', itemIndex) as string;
				const timeout = this.getNodeParameter('timeout', itemIndex, 30) as number;
				const workingDirectory = this.getNodeParameter('workingDirectory', itemIndex, '') as string;
				const envVarsConfig = this.getNodeParameter('envVars', itemIndex, {
					values: [],
				}) as { values: Array<{ name: string; value: string }> };

				let command: string;

				// Build the command based on mode
				if (mode === 'generic') {
					command = this.getNodeParameter('command', itemIndex) as string;
					if (!command.trim()) {
						throw new NodeOperationError(
							this.getNode(),
							'Command cannot be empty',
							{ itemIndex },
						);
					}
				} else {
					// Template mode
					const templateValue = this.getNodeParameter('template', itemIndex) as string;
					const template = COMMAND_TEMPLATES.find((t) => t.value === templateValue);

					if (!template) {
						throw new NodeOperationError(
							this.getNode(),
							`Template not found: ${templateValue}`,
							{ itemIndex },
						);
					}

					// Gather field values
					const fieldValues: Record<string, string | number> = {};
					for (const field of template.fields) {
						const paramName = `template_${templateValue}_${field.name}`;
						fieldValues[field.name] = this.getNodeParameter(paramName, itemIndex, field.default) as string | number;
					}

					// Render the template
					command = renderTemplate(template, fieldValues);
				}

				// Prepare environment variables
				const env = { ...process.env };
				if (envVarsConfig.values && envVarsConfig.values.length > 0) {
					for (const envVar of envVarsConfig.values) {
						if (envVar.name) {
							env[envVar.name] = envVar.value;
						}
					}
				}

				// Execute the command
				const startTime = Date.now();
				const execOptions: {
				timeout: number;
				env: NodeJS.ProcessEnv;
				maxBuffer: number;
				cwd?: string;
			} = {
					timeout: timeout * 1000,
					env,
					maxBuffer: 10 * 1024 * 1024, // 10MB buffer
				};

				if (workingDirectory) {
					execOptions.cwd = workingDirectory;
				}

				let stdout = '';
				let stderr = '';
				let error: Error | null = null;
				let exitCode = 0;

				try {
					const result = await execAsync(command, execOptions);
					stdout = String(result.stdout);
					stderr = String(result.stderr);
				} catch (execError: unknown) {
				const err = execError as { stdout?: Buffer | string; stderr?: Buffer | string; code?: number; message: string };
					error = err as Error;
					stdout = err.stdout ? (Buffer.isBuffer(err.stdout) ? err.stdout.toString() : err.stdout) : '';
					stderr = err.stderr ? (Buffer.isBuffer(err.stderr) ? err.stderr.toString() : err.stderr) : '';
					exitCode = err.code || 1;

					// If continue on fail is disabled, throw the error
					if (!this.continueOnFail()) {
						throw new NodeOperationError(
							this.getNode(),
							`Command failed with exit code ${exitCode}: ${stderr || err.message}`,
							{
								itemIndex,
								description: `Command: ${command}`,
							},
						);
					}
				}

				const executionTime = Date.now() - startTime;

				// Return the result
				returnData.push({
					json: {
						command,
						exitCode,
						stdout,
						stderr,
						executionTimeMs: executionTime,
						success: exitCode === 0,
						...(error ? { error: error.message } : {}),
					},
					pairedItem: itemIndex,
				});
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: {
							error: error.message,
							success: false,
						},
						pairedItem: itemIndex,
					});
				} else {
					if (error.context) {
						error.context.itemIndex = itemIndex;
						throw error;
					}
					throw new NodeOperationError(this.getNode(), error, {
						itemIndex,
					});
				}
			}
		}

		return [returnData];
	}
}
