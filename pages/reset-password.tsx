import Link from "next/link";
import { useState } from "react";
import { Button, Field, Message, TextLink } from "../components/ds";
import { AuthLayout } from "../components/site/AuthLayout";
import { api } from "../lib/api";
import { useQuery } from "../lib/useQuery";

export default function ResetPasswordPage() {
  const query = useQuery();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [updated, setUpdated] = useState<string | null>(null);
  const token = query?.token ?? "";

  return (
    <AuthLayout
      title='Nouveau mot de passe'
      submitLabel='Enregistrer le mot de passe'
      busyLabel='Enregistrement…'
      disabled={!token}
      intro={
        query &&
        !token && (
          <Message tone='error'>
            Ce lien est incomplet ou n’est plus valable. Demande un nouveau lien pour changer ton mot de passe.
          </Message>
        )
      }
      done={
        updated && (
          <>
            <Message tone='ok'>{updated}</Message>
            <Button as={Link} href='/signin' $block>
              Se connecter
            </Button>
          </>
        )
      }
      onSubmit={async () => {
        if (password !== confirmation) {
          throw new Error("Les deux mots de passe ne correspondent pas.");
        }

        const { message } = await api.post<{ message: string }>("/password/reset", { token, password }, "none");
        setUpdated(message);
      }}
      links={
        !updated && (
          <TextLink as={Link} href='/forgot-password'>
            Demander un nouveau lien
          </TextLink>
        )
      }
    >
      <Field
        label='Nouveau mot de passe'
        hint='Au moins 8 caractères.'
        type='password'
        autoComplete='new-password'
        minLength={8}
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <Field
        label='Confirme le mot de passe'
        type='password'
        autoComplete='new-password'
        minLength={8}
        required
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
      />
    </AuthLayout>
  );
}
