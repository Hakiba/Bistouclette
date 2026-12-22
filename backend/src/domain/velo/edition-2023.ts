import type { EditionInput } from './edition'

/** Contenu historique de la page /velo, repris à la création de la table. */
export const EDITION_2023: EditionInput = {
  year: 2023,
  title: 'Bistouclette 2023',
  status: 'published',
  blocks: [
    {
      id: 'hero',
      type: 'hero',
      title: 'Le vélo, au cœur de l’aventure.',
      text: 'Le vélo sous toutes ses formes, dans la convivialité et le respect. On part à l’aventure à plusieurs, et on partage ici les parcours de nos escapades.',
      image: { src: '/dos.png', alt: 'Parcours vélo Bistouclette' },
    },
    {
      id: 'stats',
      type: 'stats',
      items: [
        { icon: 'distance', value: '358.27 km' },
        { icon: 'elevation', value: '5 804m D+' },
        { icon: 'days', value: '5 jours' },
        { icon: 'people', value: '6 riders' },
      ],
    },
    {
      id: 'cards',
      type: 'cards',
      title: 'Pourquoi on roule avec le club',
      items: [
        {
          title: 'Convivialité',
          text: 'Des sorties à plusieurs, dans la bonne humeur et le respect de chacun.',
        },
        {
          title: 'Parcours',
          text: 'Des itinéraires variés à parcourir à vélo, à retrouver et télécharger ici.',
        },
        {
          title: 'Le vélo sous toutes ses formes',
          text: 'De la balade à l’escapade sur plusieurs jours : chacun roule à son rythme.',
        },
      ],
    },
    {
      id: 'route',
      type: 'route',
      title: 'Le parcours',
      image: { src: '/trace.png', alt: 'Trace du parcours' },
      gpx: { src: '/BISTOUCLETTE_2023.gpx', name: 'BISTOUCLETTE_2023.gpx' },
    },
  ],
}
