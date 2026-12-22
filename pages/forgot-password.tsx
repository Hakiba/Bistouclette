import Link from "next/link";
import { useState } from "react";
import { Field, Lead, Message, TextLink } from "../components/ds";
import { AuthLayout } from "../components/site/AuthLayout";
import { api } from "../lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<string | null>(null);

  return (
    <AuthLayout
      title='Mot de passe oublié'
      submitLabel='Recevoir un lien'
      busyLabel='Envoi en cours…'
      intro={<Lead>Donne l’adresse email de ton compte. Si elle existe, tu reçois un lien pour choisir un nouveau mot de passe.</Lead>}
      done={sent && <Message tone='ok'>{sent}</Message>}
      onSubmit={async () => {
        const { message } = await api.post<{ message: string }>("/password/forgot", { email }, "none");
        setSent(message);
      }}
      links={
        <TextLink as={Link} href='/signin'>
          Retour à la connexion
        </TextLink>
      }
    >
      <Field
        label='Email'
        type='email'
        autoComplete='email'
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
    </AuthLayout>
  );
}
