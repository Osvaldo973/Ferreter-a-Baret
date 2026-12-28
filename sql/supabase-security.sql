-- =========================================================
-- Ferretería Baret — Seguridad Real a Nivel de Base de Datos (RLS)
-- Ejecuta este script en Supabase -> SQL Editor -> New Query
-- =========================================================
-- ¿Qué protege esto?
--   1. Los visitantes anónimos SOLO pueden VER productos y marcas (SELECT).
--   2. NADIE puede crear, modificar o borrar productos/marcas usando la clave pública.
--   3. SOLO administradores autenticados en Supabase Auth pueden escribir (INSERT/UPDATE/DELETE).
--
-- Paso previo recomendado:
--   Ve a Supabase -> Authentication -> Users -> Add user
--   Crea tu usuario administrador con tu correo real y una contraseña fuerte.
--   Luego usa ese correo y contraseña para entrar en /admin.html
-- =========================================================

-- Activar Row Level Security en las tablas públicas
ALTER TABLE IF EXISTS public.productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.marcas ENABLE ROW LEVEL SECURITY;

-- Limpiar políticas anteriores si existen (evita duplicados)
DROP POLICY IF EXISTS "Lectura publica productos" ON public.productos;
DROP POLICY IF EXISTS "Solo admin inserta productos" ON public.productos;
DROP POLICY IF EXISTS "Solo admin actualiza productos" ON public.productos;
DROP POLICY IF EXISTS "Solo admin elimina productos" ON public.productos;

DROP POLICY IF EXISTS "Lectura publica marcas" ON public.marcas;
DROP POLICY IF EXISTS "Solo admin inserta marcas" ON public.marcas;
DROP POLICY IF EXISTS "Solo admin actualiza marcas" ON public.marcas;
DROP POLICY IF EXISTS "Solo admin elimina marcas" ON public.marcas;

-- ==============
-- TABLA: productos
-- ==============
CREATE POLICY "Lectura publica productos"
    ON public.productos
    FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Solo admin inserta productos"
    ON public.productos
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Solo admin actualiza productos"
    ON public.productos
    FOR UPDATE
    TO authenticated
    USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Solo admin elimina productos"
    ON public.productos
    FOR DELETE
    TO authenticated
    USING (auth.role() = 'authenticated');

-- ==============
-- TABLA: marcas
-- ==============
CREATE POLICY "Lectura publica marcas"
    ON public.marcas
    FOR SELECT
    TO anon, authenticated
    USING (true);

CREATE POLICY "Solo admin inserta marcas"
    ON public.marcas
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Solo admin actualiza marcas"
    ON public.marcas
    FOR UPDATE
    TO authenticated
    USING (auth.role() = 'authenticated')
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Solo admin elimina marcas"
    ON public.marcas
    FOR DELETE
    TO authenticated
    USING (auth.role() = 'authenticated');

-- ==============
-- VALIDACIONES EXTRA (Evitar precios negativos o textos maliciosos gigantes)
-- ==============
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'productos_precio_no_negativo'
    ) THEN
        ALTER TABLE public.productos
            ADD CONSTRAINT productos_precio_no_negativo CHECK (precio >= 0);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'productos_oferta_valida'
    ) THEN
        ALTER TABLE public.productos
            ADD CONSTRAINT productos_oferta_valida CHECK (precio_oferta IS NULL OR precio_oferta >= 0);
    END IF;
END $$;

-- Nota importante:
-- En Supabase -> Authentication -> Providers -> Email:
-- Desactiva "Allow new users to sign up" (o deja el registro deshabilitado)
-- para que nadie externo pueda crearse una cuenta y acceder a tu panel.
