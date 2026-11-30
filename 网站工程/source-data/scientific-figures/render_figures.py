"""Publication-style static exports, from recorded analysis only."""
from pathlib import Path
import json,hashlib
import numpy as np,pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.colors import LinearSegmentedColormap
from mpl_toolkits.mplot3d import Axes3D
R=Path(__file__).resolve().parents[1];F=R/'figures';F.mkdir(exist_ok=True)
D=json.load(open(R/'results/analysis_summary.json'));res=pd.read_csv(R/'results/differential_expression.csv.gz').set_index('gene');genes=['SIRT3','SIRT6','SIRT7','ACTA2','COL1A1']
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':9,'axes.titlesize':11,'axes.labelsize':10,'axes.linewidth':.65,'xtick.labelsize':8.5,'ytick.labelsize':8.5,'xtick.major.width':.6,'ytick.major.width':.6,'pdf.fonttype':42,'ps.fonttype':42,'svg.fonttype':'none','figure.facecolor':'white','axes.spines.top':False,'axes.spines.right':False,'savefig.facecolor':'white'})
control='#176c89';tgf='#be5b43';other='#b7c1cb';ink='#1d2d40';grid='#e7ebef'
def save(fig,key):
 for ext in ['svg','pdf','png']:fig.savefig(F/f'{key}.{ext}',dpi=600,bbox_inches='tight',pad_inches=.12)
 plt.close(fig)
def base(ax):
 ax.set_axisbelow(True);ax.tick_params(direction='out',length=3);ax.spines[['left','bottom']].set_color('#7c8a99');ax.xaxis.label.set_color(ink);ax.yaxis.label.set_color(ink)
valid=res.loc[res.padj.notna()&np.isfinite(res.log2FoldChange)].copy();valid['minus_log10_padj']=-np.log10(np.maximum(valid.padj,1e-300))
fig,ax=plt.subplots(figsize=(7.15,5.25));base(ax)
for cls,col,z in [('not_selected',other,1),('down',control,2),('up',tgf,2)]:
 q=valid[valid.display_class==cls];ax.scatter(q.log2FoldChange,q.minus_log10_padj,s=5.5 if cls=='not_selected' else 8,c=col,alpha=.52 if cls=='not_selected' else .72,lw=0,rasterized=False,zorder=z)
ax.axvline(-1,c='#a7b3bd',ls=(0,(4,3)),lw=.7,zorder=0);ax.axvline(1,c='#a7b3bd',ls=(0,(4,3)),lw=.7,zorder=0);ax.axhline(-np.log10(.05),c='#a7b3bd',ls=(0,(4,3)),lw=.7,zorder=0)
ax.set_xlim(-10.4,10.4);ax.set_ylim(-2,305);ax.set_xticks(np.arange(-10,11,5));ax.set_xlabel('log$_2$ fold change (TGF vs control)');ax.set_ylabel('$-$log$_{10}$ adjusted P');ax.set_title('TGF response in MRC-5 fibroblasts',loc='left',pad=15,fontweight='medium')
# Preselected genes are labeled independently of whether they pass display thresholds.
for g,offset in {'ACTA2':(12,9),'COL1A1':(13,8)}.items():
 r=valid.loc[g];x=r.log2FoldChange;y=r.minus_log10_padj;ax.scatter([x],[y],s=25,facecolors='white',edgecolors=ink,lw=.8,zorder=5);ax.annotate(g,(x,y),xytext=offset,textcoords='offset points',fontsize=8.5,color=ink,arrowprops={'arrowstyle':'-','color':'#7c8a99','lw':.65},zorder=6)
# Inset exposes small adjusted-P/effect differences without truncating the main plot.
ins=ax.inset_axes([.075,.50,.40,.31]);base(ins)
for cls,col in [('not_selected',other),('down',control),('up',tgf)]:
 q=valid[(valid.display_class==cls)&(valid.log2FoldChange.abs()<=2.0)&(valid.minus_log10_padj<=12)];ins.scatter(q.log2FoldChange,q.minus_log10_padj,s=3,c=col,alpha=.5,lw=0)
ins.set(xlim=(-2,2),ylim=(-.2,12),xticks=[-2,0,2],yticks=[0,5,10]);ins.axhline(-np.log10(.05),c='#a7b3bd',ls='--',lw=.5);ins.axvline(-1,c='#a7b3bd',ls='--',lw=.5);ins.axvline(1,c='#a7b3bd',ls='--',lw=.5);ins.tick_params(labelsize=7);ins.set_title('Detail: |log$_2$FC| ≤ 2',fontsize=8,pad=5)
for g,offset in {'SIRT3':(-27,8),'SIRT6':(10,10),'SIRT7':(-26,26)}.items():
 r=valid.loc[g];ins.scatter(r.log2FoldChange,r.minus_log10_padj,s=13,facecolors='white',edgecolors=ink,lw=.6);ins.annotate(g,(r.log2FoldChange,r.minus_log10_padj),xytext=offset,textcoords='offset points',fontsize=7,color=ink,bbox={'facecolor':'white','edgecolor':'none','pad':1,'alpha':.88},arrowprops={'arrowstyle':'-','color':'#7c8a99','lw':.5})
handles=[Line2D([0],[0],marker='o',lw=0,c=c,markersize=4,label=l) for c,l in [(control,f"Down ({D['display_down']:,})"),(other,'Other'),(tgf,f"Up ({D['display_up']:,})")]];ax.legend(handles=handles,loc='upper right',frameon=False,fontsize=8)
fig.text(.125,.008,'GSE97829 · 3 control + 3 TGF · 24 h · exploratory RNA-seq analysis',fontsize=8,color='#607080');fig.subplots_adjust(bottom=.16,top=.9,left=.12,right=.97);save(fig,'volcano')
# PCA: no confidence ellipses from n=3 groups.
scores=pd.DataFrame(D['PCA_scores']);vr=np.array(D['PCA_variance_ratio'])*100
fig,ax=plt.subplots(figsize=(6.6,5.1));base(ax);ax.axhline(0,c=grid,lw=.7);ax.axvline(0,c=grid,lw=.7)
for group,col,marker,label in [('control',control,'o','Control'),('tgf',tgf,'D','TGF')]:
 q=scores[scores.group==group];ax.scatter(q.PC1,q.PC2,s=50,c=col,marker=marker,edgecolors='white',lw=.8,label=label,zorder=3)
 for k,(_,r) in enumerate(q.iterrows()):ax.annotate(r.label,(r.PC1,r.PC2),xytext=(7,7 if k!=1 else -12),textcoords='offset points',color=ink,fontsize=9)
ax.margins(.20,.22);ax.set_xlabel(f'PC1 ({vr[0]:.2f}%)');ax.set_ylabel(f'PC2 ({vr[1]:.2f}%)');ax.set_title('Sample structure',loc='left',pad=14);ax.legend(frameon=False,loc='best',fontsize=9);fig.text(.13,.012,'Blind VST · top 500 variable genes · each point is one RNA-seq library',fontsize=8,color='#607080');fig.tight_layout(rect=[0,.05,1,1]);save(fig,'pca-2d')
fig=plt.figure(figsize=(7.0,5.4));ax=fig.add_subplot(111,projection='3d');ax.computed_zorder=False
for group,col,marker,label in [('control',control,'o','Control'),('tgf',tgf,'D','TGF')]:
 q=scores[scores.group==group];ax.scatter(q.PC1,q.PC2,q.PC3,s=48,c=col,marker=marker,edgecolors='white',lw=.7,depthshade=False,label=label,zorder=4)
 for _,r in q.iterrows():ax.text(r.PC1,r.PC2,r.PC3+.7,r.label,color=ink,fontsize=8,zorder=5)
for axis in [ax.xaxis,ax.yaxis,ax.zaxis]:axis.pane.set_facecolor((.97,.98,.99,1));axis.pane.set_edgecolor((.88,.91,.94,1));axis._axinfo['grid'].update(color=grid,linewidth=.5)
ax.set_xlabel(f'PC1 ({vr[0]:.2f}%)',labelpad=9);ax.set_ylabel(f'PC2 ({vr[1]:.2f}%)',labelpad=9);ax.set_zlabel(f'PC3 ({vr[2]:.2f}%)',labelpad=9);ax.view_init(elev=22,azim=38);ax.tick_params(labelsize=8);ax.set_title('Sample structure in three components',loc='left',pad=16);ax.legend(frameon=False,loc='upper right',bbox_to_anchor=(1.14,.96),fontsize=9);fig.text(.10,.012,'GSE97829 · blind VST · top 500 variable genes · fixed-view export',fontsize=8,color='#607080');fig.subplots_adjust(left=.02,right=.88,bottom=.06,top=.91);save(fig,'pca-3d')
# Five prespecified genes, no significance-selected heatmap.
heat=pd.DataFrame(D['heatmap']);hm=heat.pivot(index='gene',columns='label',values='row_z').loc[genes,['C1','C2','C3','T1','T2','T3']];cmap=LinearSegmentedColormap.from_list('fibro_diverging',['#245f86','#f6f8fa','#b95b43'])
fig,ax=plt.subplots(figsize=(6.4,4.4));im=ax.imshow(hm,cmap=cmap,vmin=-2,vmax=2,aspect='auto');ax.set_xticks(range(6),hm.columns);ax.set_yticks(range(5),genes,fontstyle='italic');ax.tick_params(length=0,pad=8);ax.set_xticks(np.arange(-.5,6,1),minor=True);ax.set_yticks(np.arange(-.5,5,1),minor=True);ax.grid(which='minor',c='white',lw=2);ax.tick_params(which='minor',length=0);ax.spines[:].set_visible(False);ax.set_title('Five-gene expression profile',loc='left',pad=30)
for j,col in enumerate([control]*3+[tgf]*3):ax.plot([j-.48,j+.48],[-.64,-.64],c=col,lw=5,solid_capstyle='butt',clip_on=False)
cbar=fig.colorbar(im,ax=ax,fraction=.036,pad=.04);cbar.set_label('Row z-score (blind VST)',labelpad=10);cbar.outline.set_visible(False);cbar.set_ticks([-2,-1,0,1,2]);fig.text(.14,.01,'C1–C3: control · T1–T3: TGF · colors compare each gene across samples',fontsize=8,color='#607080');fig.tight_layout(rect=[0,.06,1,1]);save(fig,'heatmap')
# Prespecified original CPM readout, unconnected samples, mean bars only.
dots=pd.DataFrame(D['expression']);fig,axes=plt.subplots(1,5,figsize=(10.1,3.6))
for ax,g in zip(axes,genes):
 base(ax)
 for j,(group,col,marker) in enumerate([('control',control,'o'),('tgf',tgf,'D')]):
  q=dots[(dots.gene==g)&(dots.group==group)].sort_values('sample');y=q.log2_CPM1.to_numpy();x=j+np.array([-.11,0,.11]);ax.scatter(x,y,s=27,marker=marker,c=col,edgecolors='white',lw=.5,zorder=3);ax.plot([j-.18,j+.18],[y.mean()]*2,c=ink,lw=1.1,zorder=4)
 ax.set_title(g,fontstyle='italic',fontsize=11,pad=12);ax.set_xlim(-.45,1.45);ax.set_xticks([0,1],['Control','TGF'],fontsize=8.5);ax.margins(y=.22);ax.set_ylabel('log$_2$(CPM + 1)' if g==genes[0] else '')
fig.text(.075,.01,'GSE97829 · individual libraries (n = 3 per group) · bars indicate means · independent y axes',fontsize=8,color='#607080');fig.tight_layout(rect=[0,.06,1,1],w_pad=2);save(fig,'expression')
for g in genes:
 fig,ax=plt.subplots(figsize=(4.1,3.8));base(ax)
 for j,(group,col,marker) in enumerate([('control',control,'o'),('tgf',tgf,'D')]):
  q=dots[(dots.gene==g)&(dots.group==group)].sort_values('sample');y=q.log2_CPM1.to_numpy();ax.scatter(j+np.array([-.10,0,.10]),y,s=38,marker=marker,c=col,edgecolors='white',lw=.6,zorder=3);ax.plot([j-.16,j+.16],[y.mean()]*2,c=ink,lw=1.2)
 ax.set(title=g,xlim=(-.5,1.5),xticks=[0,1],xticklabels=['Control','TGF'],ylabel='log$_2$(CPM + 1)');ax.margins(y=.18);fig.tight_layout();save(fig,'expression-'+g)
manifest=[]
for f in sorted(F.iterdir()):manifest.append({'file':f.name,'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'png_dpi':600 if f.suffix=='.png' else None})
(R/'results/figure_manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print(json.dumps({'figures':len(manifest),'total_bytes':sum(x['bytes'] for x in manifest)}))
