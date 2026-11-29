import { LinearGradient, type LinearGradientProps } from 'expo-linear-gradient';
import { cssInterop } from 'nativewind';

type GradientProps = LinearGradientProps & { className?: string };

/**
 * LinearGradient with NativeWind support. `className` is compiled into `style`,
 * so layout and radius can be written as utilities while colours stay as props
 * (NativeWind v4 has no gradient utilities on native).
 */
export function Gradient(props: GradientProps) {
  const { className: _className, ...rest } = props;
  return <LinearGradient {...rest} />;
}

cssInterop(Gradient, { className: 'style' });
