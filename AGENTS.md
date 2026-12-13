<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Application architecture
- Public directory pages load published database records through server functions and TanStack Query; this preserves SSR and keeps unpublished information private.
- Account and administration pages live under the client-only authenticated layout; endpoint auth and database policies remain the security boundary.
- Roles are separate scoped assignments, not profile metadata; university content editing requires explicit university-admin assignment even for platform administrators.
- Knowledge records are the current source of truth, embedded with the configured native embedding dimensions; chat retrieval reads fresh published records for every question.
- Every chat thread has a route-derived ID and persisted AI SDK UI messages; the authenticated streaming route adapts typed Gateway events to AI SDK UI streams and persists on completion.
- Compose chat transcript, messages, composer, and loading state from installed AI Elements; this preserves streaming and accessible chat controls.
- Chat receives the complete published directory alongside semantically ranked records and recent user-question context; broad lists and follow-ups must not depend on a six-record subset.
