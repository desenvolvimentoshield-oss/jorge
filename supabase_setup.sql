-- SCRIPT DE CONFIGURAÇÃO SUPABASE (CON矯正SYNC) - VERSÃO CORRIGIDA
-- Execute este script no SQL Editor do seu projeto Supabase

-- 1. Criação da tabela de persistência
CREATE TABLE IF NOT EXISTS public.user_data (
    id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
    state JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Habilitar Row Level Security (RLS)
ALTER TABLE public.user_data ENABLE ROW LEVEL SECURITY;

-- 3. Criar Políticas de Acesso
-- Remove política se já existir para evitar erro
DROP POLICY IF EXISTS "Users can access their own data" ON public.user_data;
CREATE POLICY "Users can access their own data" 
ON public.user_data 
FOR ALL 
USING (auth.uid() = id);

-- 4. Função para atualizar o timestamp automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 5. Criar Gatilho (Trigger) com verificação segura
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_user_data_updated_at') THEN
        CREATE TRIGGER update_user_data_updated_at
        BEFORE UPDATE ON public.user_data
        FOR EACH ROW
        EXECUTE PROCEDURE update_updated_at_column();
    END IF;
END $$;
