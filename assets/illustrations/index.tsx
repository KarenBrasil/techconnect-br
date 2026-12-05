import React from 'react';
import { Image, ImageSourcePropType, ImageStyle, StyleProp, View } from 'react-native';
import { useTheme } from '../../src/theme/ThemeContext';

interface IlluProps {
  style?: StyleProp<ImageStyle>;
  width?: number;
  height?: number;
}

// As ilustrações são desenhos de traço preto com fundo transparente.
// No modo escuro o traço sumiria no fundo preto, então elas ganham uma "placa"
// clara de cantos arredondados, como um cartão.
function criarIlustracao(source: ImageSourcePropType) {
  return function Ilustracao({ style, width = 200, height = 180 }: IlluProps) {
    const { isDark } = useTheme();
    const imagem = (
      <Image source={source} resizeMode="contain" style={[{ width, height }, !isDark && style]} />
    );
    if (!isDark) return imagem;

    const respiro = Math.round(Math.min(width, height) * 0.08);
    return (
      <View
        style={[
          {
            backgroundColor: '#EDEDF0',
            borderRadius: Math.round(Math.min(width, height) * 0.16),
            padding: respiro,
            alignSelf: 'center',
            overflow: 'hidden',
          },
          style as any,
        ]}
      >
        <Image
          source={source}
          resizeMode="contain"
          style={{ width: width - respiro * 2, height: height - respiro * 2 }}
        />
      </View>
    );
  };
}

// 1. Três pessoas olhando pra cima (Sobre / Boas-vindas)
export const IlluCommunity = criarIlustracao(require('../illustrations_png/png_transparente_1.png'));
// 2. Mulher no notebook com currículo (Login / Cadastro)
export const IlluLogin = criarIlustracao(require('../illustrations_png/png_transparente_2.png'));
// 3. Mão tirando foto de perfil do celular (Publicar vaga / Perfil)
export const IlluPostJob = criarIlustracao(require('../illustrations_png/png_transparente_3.png'));
// 4. Quatro pessoas no quebra-cabeça (Conexões)
export const IlluMatches = criarIlustracao(require('../illustrations_png/png_transparente_4.png'));
// 5. Prancheta com currículo e check (Vagas salvas)
export const IlluSavedJobs = criarIlustracao(require('../illustrations_png/png_transparente_5.png'));
// 6. Duas pessoas ao redor do perfil (Recrutadores)
export const IlluNetworking = criarIlustracao(require('../illustrations_png/png_transparente_6.png'));
// 7. Mulher apresentando gráficos (Painel)
export const IlluDashboard = criarIlustracao(require('../illustrations_png/png_transparente_7.png'));
// 8. Mãos segurando perfil com check (Sucesso)
export const IlluSuccess = criarIlustracao(require('../illustrations_png/png_transparente_8.png'));

// Nomes antigos, mantidos para não quebrar telas
export const IlluRecruiter = IlluLogin;
export const IlluOnboarding = IlluCommunity;
export const IlluResume = IlluSavedJobs;
export const IlluProfile = IlluPostJob;
export const IlluSearch = IlluDashboard;
