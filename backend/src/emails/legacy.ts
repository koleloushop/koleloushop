import { createHash } from 'node:crypto';

/**
 * Empreintes des anciens textes par defaut des e-mails.
 * Au deploiement, le seed remplace le contenu d'une langue uniquement s'il est encore
 * identique a l'un de ces anciens textes : un modele personnalise dans l'administration
 * n'est jamais ecrase.
 */
export const LEGACY_TEMPLATE_HASHES = new Set<string>([
  // résumé quotidien (remplacé par le résumé hebdomadaire)
  '50ebf337cbb023cf',
  '6685d81066cfdd30',
  'bbd424b7d14ab6b2',
  '85a16f31dbf28662',
  'da01bf17d235f7d6',
  '68ce90cf0c417663',
  'a1b3aa01ab6eaa36',
  '8a6f5db4d5920f58',
  'a6a352017b9160f8',
  '97e1edd1ecb06a9a',
  'dd2f08a2d8ed69ff',
  '82fcb442fe1ddd6f',
  '9498a498d7a45980',
  'af097e297563d5cf',
  '7009207114178d10',
  '09015ca985b88f34',
  '19f4ce85b0412e95',
  '50a870d84e916b01',
  '3d44daa6eb50a24c',
  '4e62a4b8f8128962',
  '46613901ae7008ab',
  '019d5125c2638042',
  '8df9bcdde04591d5',
  '197ac5bd803988c9',
  '6315172090856b18',
  '282470cf49af342d',
  '1e69cea5343efb70',
  'ec6e6a548b8bd473',
  '0b9d0e8f6152d20a',
  'a1739e042de993ef',
  'a59316822f5c2606',
  '9e92835b588e7a8b',
  '6dded855e5d12619',
  'cc5e3000aa3e3419',
  'bf28a5aca9035b96',
  '10b77896084370f8',
  'ff527e67af02714b',
  '78003acce5633bba',
  '768fbe8166513c70',
  '11805478570a6cc9',
  'a3424ac2fe373550',
  '4e1b3f561aa699b7',
  '3bd53ae3cfd74b90',
  '0f9919015eb4961b',
  'd53ff0f22226fc70',
  '9afe5fd3f8e1af99',
  '4e51195e95f392a2',
  '0c278b14e7e0b7de',
  'a188e5041fda0ffe',
  'a7017b7bbbf1e6fe',
  '6c00316b2de80c51',
  'd51b79d4bd1b8ea1',
  'a9c28b365562fab2',
  '6961ca473544af1a',
  'e52b13dba834b73c',
  '2fc961c3cd0998aa',
  'd3d5b71853ab916f',
  '5760c54bc01d1cab',
  '1503e1c82af96af3',
  '7a12e3d49e3e70dd',
  '23ff5f9278ba076c',
  '3e9aa6bc10087615',
  '333f31afbf7a8691',
  '267d3868fbfa4bca',
  '267d3868fbfa4bca',
  '267d3868fbfa4bca',
  'f41cffce7d6f7801',
  'ec39345ada7204c1',
  'fde65853c6df633d',
  '4560137a72ed6a19',
  '1894a0794d91d46b',
  '2a67f68d395cc716',
  'fc09baf8e42657c8',
  '198a2771ee2d0a4e',
  '684c59e4cdeba9e0',
  '0aab24df139dbe0e',
  'a84697c5958252b7',
  'aba9f81f0ca6cb29',
  '02157405c1fce87c',
  'a10b51906037c0ec',
  '127e37e2363b7f5f',
  '829cae383aaaa718',
  'c86ac8bcc8c715a0',
  'bc0a2d4bb92d3b87',
  '7289955afa510975',
  '14afda12b41dfe0c',
  '437ac41e062e4c06',
  '847927aefc71276e',
  'de4803259211920e',
  'db6b36ea1cb10bc9',
  '7375b7fc867c3fa3',
  '5d69aa237479d356',
  '1ed88a4c01d61d2a',
  'c824fb3c96c785bc',
  'a821603ebe3fed93',
  'e9ef01ea643fa74b',
  '5228406884826474',
  'a720d9dc04fdb9ce',
  'ee025e36a035ddf4',
]);

export interface TemplateText { subject?: string | null; body?: string | null; button?: string | null }

/** Empreinte courte d'un contenu (objet + corps + bouton). */
export function templateHash(c: TemplateText | null | undefined): string {
  return createHash('sha1').update([c?.subject ?? '', c?.body ?? '', c?.button ?? ''].join('\n')).digest('hex').slice(0, 16);
}

/** Vrai si ce contenu peut etre remplace par le nouveau texte par defaut. */
export function isUntouchedDefault(c: TemplateText | null | undefined): boolean {
  if (!c || (!c.subject && !c.body)) return true;
  return LEGACY_TEMPLATE_HASHES.has(templateHash(c));
}
