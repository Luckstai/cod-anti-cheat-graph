/* eslint-disable no-console */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log(
        '🧹 Limpando todas as tabelas do schema public (TRUNCATE … RESTART IDENTITY CASCADE)…'
    );

    await prisma.$executeRawUnsafe(`
DO
$$
DECLARE
  stm TEXT;
BEGIN
  SELECT 'TRUNCATE TABLE '
         || string_agg(format('%I.%I', schemaname, tablename), ', ')
         || ' RESTART IDENTITY CASCADE'
  INTO stm
  FROM pg_tables
  WHERE schemaname = 'public'
    AND tablename <> '_prisma_migrations';  -- opcional

  IF stm IS NOT NULL THEN
    EXECUTE stm;
  END IF;
END;
$$;
  `);

    console.log('✅ Concluído.');
}

main()
    .catch(e => {
        console.error('❌ Erro ao limpar banco:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
