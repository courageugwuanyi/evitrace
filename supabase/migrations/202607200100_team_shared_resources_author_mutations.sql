-- Authors can correct or remove their own team broadcasts.
DROP POLICY IF EXISTS "Authors can update own shared resources" ON public.team_shared_resources;
CREATE POLICY "Authors can update own shared resources"
  ON public.team_shared_resources FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Authors can delete own shared resources" ON public.team_shared_resources;
CREATE POLICY "Authors can delete own shared resources"
  ON public.team_shared_resources FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);
