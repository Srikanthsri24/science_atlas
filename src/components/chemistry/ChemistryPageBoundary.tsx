import{Component,createRef,type ReactNode}from'react';
import './chemistryPageBoundary.css';
interface Props{children:ReactNode;resetKey:string}
/** Keep a rejected lazy lab import inside Chemistry rather than blanking the app. */
export default class ChemistryPageBoundary extends Component<Props,{failed:boolean}>{
 state={failed:false};private heading=createRef<HTMLHeadingElement>();
 static getDerivedStateFromError(){return{failed:true}}
 componentDidCatch(){this.heading.current?.focus()}
 componentDidUpdate(previous:Props){if(previous.resetKey!==this.props.resetKey&&this.state.failed)this.setState({failed:false})}
 render(){if(!this.state.failed)return this.props.children;return <section className='panel chemistry-page-recovery' role='alert'><span className='eyebrow'>SCIENCE ATLAS 360°</span><h1 ref={this.heading} tabIndex={-1}>This lab needs to reload</h1><p>The page could not finish loading. Reload it to continue, or return to Chemistry Labs.</p><p>Saved notebooks are kept on this device.</p><div><button onClick={()=>window.location.reload()}>Reload lab</button><a href='#chemistry'>Chemistry Labs</a></div></section>}
}
