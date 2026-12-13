<script module lang="ts">
	import { expect, fn } from 'storybook/test';
	import preview from '../../../.storybook/preview';
	import type { Credentials } from '#lib/auth/credentials.ts';
	import LoginForm from './LoginForm.svelte';

	type Login = (credentials: Credentials) => Promise<string | null>;

	const accept = fn<Login>(() => Promise.resolve(null));
	const reject = fn<Login>(() => Promise.resolve('Usuário ou senha incorretos.'));
	const neverAnswer = fn<Login>(() => new Promise(() => {}));

	const { Story } = preview.meta({
		component: LoginForm,
		parameters: { layout: 'fullscreen' },
		args: { onlogin: accept }
	});
</script>

<!-- What the user types is handed to `onlogin`, with an empty honeypot field. -->
<Story
	name="Default"
	play={async ({ canvas, userEvent }) => {
		await userEvent.type(canvas.getByLabelText('Usuário'), 'carlos');
		await userEvent.type(canvas.getByLabelText('Senha'), 'segredo1');
		await userEvent.click(canvas.getByLabelText('Manter conectado neste aparelho'));
		await userEvent.click(canvas.getByRole('button', { name: 'Entrar' }));
		await expect(accept).toHaveBeenCalledWith({
			username: 'carlos',
			password: 'segredo1',
			keep: false,
			website: ''
		});
		await expect(canvas.getByRole('alert')).toBeEmptyDOMElement();
	}}
/>

<!-- Nothing is sent until both fields are filled in. -->
<Story
	name="Missing fields"
	play={async ({ canvas, userEvent }) => {
		await userEvent.type(canvas.getByLabelText('Usuário'), 'carlos');
		await userEvent.click(canvas.getByRole('button', { name: 'Entrar' }));
		await expect(canvas.getByRole('alert')).toHaveTextContent('Informe usuário e senha.');
		await expect(accept).not.toHaveBeenCalled();
	}}
/>

<!-- A refused login keeps the username, and clears and focuses the password. -->
<Story
	name="Rejected"
	args={{ onlogin: reject }}
	play={async ({ canvas, userEvent }) => {
		await userEvent.type(canvas.getByLabelText('Usuário'), 'carlos');
		await userEvent.type(canvas.getByLabelText('Senha'), 'errada');
		await userEvent.click(canvas.getByRole('button', { name: 'Entrar' }));
		await expect(await canvas.findByText('Usuário ou senha incorretos.')).toBeVisible();
		await expect(canvas.getByLabelText('Usuário')).toHaveValue('carlos');
		await expect(canvas.getByLabelText('Senha')).toHaveValue('');
		await expect(canvas.getByLabelText('Senha')).toHaveFocus();
	}}
/>

<!-- The button is blocked while the login is being checked. -->
<Story
	name="Submitting"
	args={{ onlogin: neverAnswer }}
	play={async ({ canvas, userEvent }) => {
		await userEvent.type(canvas.getByLabelText('Usuário'), 'carlos');
		await userEvent.type(canvas.getByLabelText('Senha'), 'segredo1{Enter}');
		await expect(canvas.getByRole('button', { name: 'Entrando…' })).toBeDisabled();
	}}
/>

<!-- Firebase accepted the login and the profile is loading. -->
<Story
	name="Busy"
	args={{ busy: true }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('button', { name: 'Entrando…' })).toBeDisabled();
	}}
/>

<!-- The last session ended because the account was used on another device. -->
<Story
	name="Session ended"
	args={{
		message:
			'Sua conta foi conectada em outro aparelho (celular Android). Só é permitido 1 aparelho por usuário – entre de novo para usar aqui.'
	}}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('alert')).toHaveTextContent('outro aparelho');
	}}
/>

<!-- The eye button shows what was typed. -->
<Story
	name="Password visible"
	play={async ({ canvas, userEvent }) => {
		await userEvent.type(canvas.getByLabelText('Senha'), 'segredo1');
		await expect(canvas.getByLabelText('Senha')).toHaveAttribute('type', 'password');
		await userEvent.click(canvas.getByRole('button', { name: 'Mostrar senha' }));
		await expect(canvas.getByLabelText('Senha')).toHaveAttribute('type', 'text');
	}}
/>
